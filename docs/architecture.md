# Architecture

<!-- Keep this to about one page. Only write what is hard to see from the code. -->

## Overview
A React app that runs entirely in the browser. `App` shows only the sign-in form until someone is signed in. It gets the lists of the account from `useLists`. When the app is not connected to Supabase, such as in most tests, there is no sign-in form and `useLists` gives the lists of this browser. Every change goes through its `updateList`. Without an account, a change is applied to the stored list, so phrases saved in another tab are kept. Screens are built with Mantine components, and `App` holds the provider, which follows the device's light or dark mode.

## Modules
Folders are in `src/ten-minutes/`.

| Folder | Responsibility | Must not |
| --- | --- | --- |
| `src/phrases/` | The phrase form and list, the word list, the `Phrase` type that both use, reading and writing phrases, and reading CSV files | Use localStorage outside `phraseStorage.ts` |
| `src/study/` | The study session, and when a phrase or word is next due. Progress is part of each stored `Phrase` | Read or write localStorage; `App` saves the marks |
| `src/settings/` | The settings dialog, and reading and writing the settings | Use localStorage outside `settingsStorage.ts` |
| `src/account/` | Signing in and out, the Supabase client, choosing which lists to show, and saving to the account | Create another Supabase client outside `supabase.ts`, or read and write entries outside `accountStorage.ts` |
| `supabase/migrations/` | The database tables and who can access them | Be changed after a file was run on the real project |
| `src/theme.ts` | The main color, and text colors that reach 4.5:1 contrast in both modes | |

## Data and external services
Supabase handles signing in, and its client keeps the session in localStorage. Without its environment variables, the app has no accounts and makes no requests. Its database has an `entries` table for phrases and words, where each user can access only their own rows. See decision [0004](decisions/0004-database-first.md) for changing the database.

Changes to an account are sent one at a time, in order, and wait in memory until they arrive. Each one is safe to send twice, because the app creates the ids. Only the changed fields are sent, so two devices only overwrite each other when both change the same field; the last one wins.

Without an account, phrases are a JSON array in localStorage under `ten-minutes.phrases`, and vocabulary words are another under `ten-minutes.words`. Damaged data makes the app fail to start, so that a later save cannot overwrite it. Settings are a JSON object under `ten-minutes.settings`; damaged settings are replaced by the defaults.

## Hosting
Netlify builds `master` and serves it as a static site, using the settings in `netlify.toml`. Work collects on `development` and reaches `master` in releases. See decisions [0001](decisions/0001-host-on-netlify.md), [0002](decisions/0002-release-from-development.md), and [0003](decisions/0003-use-supabase.md) for Supabase.
