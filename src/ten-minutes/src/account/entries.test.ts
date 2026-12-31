// @vitest-environment node
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'

const migrations = import.meta.glob<string>('../../supabase/migrations/*.sql', { query: '?raw', import: 'default', eager: true })

const ME = '00000000-0000-0000-0000-000000000001'
const OTHER = '00000000-0000-0000-0000-000000000002'
const ENTRY = '00000000-0000-0000-0000-00000000000a'

const db = new PGlite()

beforeAll(async () => {
  // The parts of a Supabase project that the migrations rely on.
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.user', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    -- Older Supabase projects open every new table to both roles.
    alter default privileges in schema public grant all on tables to anon, authenticated;
    insert into auth.users values ('${ME}'), ('${OTHER}');
  `)
  for (const file of Object.keys(migrations).sort()) await db.exec(migrations[file])
}, 30_000)

afterAll(() => db.close())

beforeEach(async () => {
  await db.exec('delete from entries')
  await runAs(ME, `insert into entries (id, kind, text, meaning) values ('${ENTRY}', 'phrase', 'break the ice', '-')`)
})

// Runs SQL like a request from this user, or from someone who is not signed in.
function runAs(user: string | null, sql: string, params?: unknown[]) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('test.user', $1, true)`, [user ?? ''])
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`)
    return tx.query<Record<string, unknown>>(sql, params)
  })
}

async function myTexts() {
  const { rows } = await runAs(ME, 'select text from entries order by position desc')
  return rows.map((row) => row.text)
}

test('refuses someone who is not signed in', async () => {
  for (const sql of ['select * from entries', `update entries set text = 'x'`, 'delete from entries']) {
    await expect(runAs(null, sql)).rejects.toThrow('permission denied')
  }
  await expect(runAs(null, `insert into entries (id, user_id, kind, text, meaning) values (gen_random_uuid(), '${ME}', 'word', 'x', '-')`))
    .rejects.toThrow('permission denied')
})

test('hides my entries from another user, who cannot change or delete them', async () => {
  expect((await runAs(OTHER, 'select * from entries')).rows).toEqual([])
  expect((await runAs(OTHER, `update entries set text = 'x' returning id`)).rows).toEqual([])
  expect((await runAs(OTHER, 'delete from entries returning id')).rows).toEqual([])
  expect(await myTexts()).toEqual(['break the ice'])
})

test('refuses entries that another user adds as me or gives to me', async () => {
  const add = (owner: string) => runAs(OTHER, `insert into entries (id, user_id, kind, text, meaning) values (gen_random_uuid(), '${owner}', 'word', 'x', '-')`)
  await expect(add(ME)).rejects.toThrow('row-level security')
  await add(OTHER)
  await expect(runAs(OTHER, `update entries set user_id = '${ME}'`)).rejects.toThrow('row-level security')
  expect(await myTexts()).toEqual(['break the ice'])
})

test('lets me add, read, change and delete my own entries', async () => {
  await runAs(ME, `update entries set times_remembered = 1, due_date = '2026-03-09' where id = '${ENTRY}'`)
  const { rows } = await runAs(ME, 'select user_id, text, times_remembered, due_date::text from entries')
  expect(rows).toEqual([{ user_id: ME, text: 'break the ice', times_remembered: 1, due_date: '2026-03-09' }])
  await runAs(ME, `delete from entries where id = '${ENTRY}'`)
  expect(await myTexts()).toEqual([])
})

test('keeps the order of a large import, above older entries', async () => {
  const imported = Array.from({ length: 2000 }, (_, i) => ({ id: crypto.randomUUID(), kind: 'phrase', text: `phrase ${i}`, meaning: '-' }))
  // Supabase adds rows from JSON in this way.
  await runAs(ME, `insert into entries (id, kind, text, meaning)
    select id, kind, text, meaning from json_to_recordset($1) as row (id uuid, kind text, text text, meaning text)`, [JSON.stringify(imported)])
  expect(await myTexts()).toEqual([...imported.map((entry) => entry.text).reverse(), 'break the ice'])
})
