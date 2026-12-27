# Architecture

<!-- Keep this to about one page. Only write what is hard to see from the code. -->

## Overview
A React app that runs entirely in the browser. `App` holds the phrases in state and writes the whole list to storage on every change.

## Modules
Folders are in `src/ten-minutes/`.

| Folder | Responsibility | Must not |
| --- | --- | --- |
| `src/phrases/` | The phrase form, the `Phrase` type, and reading and writing phrases | Use localStorage outside `phraseStorage.ts` |

## Data and external services
No server or third-party API. Phrases are a JSON array in localStorage under `ten-minutes.phrases`. Damaged data makes the app fail to start, so that a later save cannot overwrite it.
