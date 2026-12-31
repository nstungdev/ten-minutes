import type { Kind, Phrase } from '../phrases/phraseStorage.ts'
import { supabase } from './supabase.ts'

export type Lists = Record<Kind, Phrase[]>

// One list before and after a change.
export type Change = { kind: Kind; before: Phrase[]; after: Phrase[] }

const COLUMNS = {
  text: 'text',
  meaning: 'meaning',
  pronunciation: 'pronunciation',
  partOfSpeech: 'part_of_speech',
  example: 'example',
  timesRemembered: 'times_remembered',
  dueDate: 'due_date',
} as const

type Field = keyof typeof COLUMNS
const FIELDS = Object.keys(COLUMNS) as Field[]

type Row = { id: string; kind: Kind; position: number } & Record<(typeof COLUMNS)[Field], string | number | null>

function toPhrase(row: Row) {
  const filled = FIELDS.filter((field) => row[COLUMNS[field]] !== null)
  return Object.fromEntries([['id', row.id], ...filled.map((field) => [field, row[COLUMNS[field]]])]) as Phrase
}

// An empty field is sent as null, because undefined would leave the old value in the database.
function toColumns(phrase: Phrase, fields = FIELDS) {
  return Object.fromEntries(fields.map((field) => [COLUMNS[field], phrase[field] ?? null]))
}

function entries() {
  return supabase!.from('entries')
}

// Loads in parts, because Supabase limits how many rows it returns at once.
export async function loadEntries(): Promise<Lists> {
  const rows: Row[] = []
  for (;;) {
    let query = entries().select('*', { count: 'exact' }).order('position', { ascending: false })
    const last = rows.at(-1)
    if (last) query = query.lt('position', last.position)
    // The app offers to try again, which is faster than waiting for the client's own retries.
    const { data, count } = await query.retry(false).throwOnError()
    rows.push(...data)
    if (data.length === 0 || data.length === count) break
  }
  const list = (kind: Kind) => rows.filter((row) => row.kind === kind).map(toPhrase)
  return { phrase: list('phrase'), word: list('word') }
}

// Safe to repeat when it is not known whether an earlier try arrived.
export async function sendChange({ kind, before, after }: Change) {
  const old = new Map(before.map((phrase) => [phrase.id, phrase]))
  const kept = new Set(after.map((phrase) => phrase.id))

  // The database puts later rows higher in the list.
  const added = after.filter((phrase) => !old.has(phrase.id)).reverse()
  if (added.length > 0) {
    const rows = added.map((phrase) => ({ id: phrase.id, kind, ...toColumns(phrase) }))
    await entries().upsert(rows, { onConflict: 'id', ignoreDuplicates: true }).throwOnError()
  }
  for (const phrase of after) {
    const previous = old.get(phrase.id)
    // Only these fields, to keep what another device changed in the others.
    const changed = previous ? FIELDS.filter((field) => phrase[field] !== previous[field]) : []
    if (changed.length > 0) await entries().update(toColumns(phrase, changed)).eq('id', phrase.id).throwOnError()
  }
  for (const { id } of before) {
    if (!kept.has(id)) await entries().delete().eq('id', id).throwOnError()
  }
}
