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

// Returns false when the browser refuses to store the data.
export function savePhrases(phrases: Phrase[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(phrases))
    return true
  } catch {
    return false
  }
}
