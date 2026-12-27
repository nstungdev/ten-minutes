export type Phrase = {
  id: string
  text: string
  meaning: string
}

const STORAGE_KEY = 'ten-minutes.phrases'

// Throws on damaged data, so that the next save cannot overwrite it.
export function loadPhrases(): Phrase[] {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
}

// Applies the change to what is stored now, so phrases saved in another tab are kept.
// Returns null when the phrases cannot be read or the browser refuses to store them.
export function updatePhrases(change: (phrases: Phrase[]) => Phrase[]): Phrase[] | null {
  try {
    const phrases = change(loadPhrases())
    localStorage.setItem(STORAGE_KEY, JSON.stringify(phrases))
    return phrases
  } catch {
    return null
  }
}
