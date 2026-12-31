# 0004. Change the database first, with SQL files in the repository

- Date: 2026-12-31
- Issue: #63

## Context
The browser calls the Supabase database directly, so the database itself has to keep each user's data private. Its tables and access rules need the same review and history as code.

## Decision
Every change to the database is a SQL file in `src/ten-minutes/supabase/migrations/`, written before the code that uses it. A code-first tool, such as Prisma, would need a server and does not cover the access rules well.

The tests run these files in PGlite, a Postgres inside Node. The Supabase command line tool could run a full copy of Supabase, but needs Docker.

## Changing the database
1. Add a file named `<yyyymmddhhmmss>_<name>.sql`. Never edit one that has been run on the real project.
2. For a new table, turn on row level security, grant access explicitly, and test both in `src/account/entries.test.ts`.
3. After the review, run the file once in the SQL Editor of the Supabase project. Do this before releasing code that needs it.

## Consequences
- Do not change tables in the Supabase dashboard, or the files no longer match the database.
- Nothing records which files were run on the real project. Revisit this when there are more than a few, for example with the Supabase command line tool.
- Old versions of the app can still be open, so prefer adding columns to renaming or removing them.
