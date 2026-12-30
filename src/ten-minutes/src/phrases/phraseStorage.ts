export type Phrase = {
  id: string
  text: string
  meaning: string
  // Only for vocabulary words, and missing when left empty.
  pronunciation?: string
  partOfSpeech?: string
  example?: string
  // Study progress, missing until the phrase is studied. The date is a day on this device, such as 2026-03-09.
  timesRemembered?: number
  dueDate?: string
}

export type WordDetails = Pick<Phrase, 'pronunciation' | 'partOfSpeech' | 'example'>

export const PARTS_OF_SPEECH = ['noun', 'verb', 'adjective', 'adverb', 'pronoun', 'preposition', 'conjunction', 'interjection']

// A vocabulary word has the same shape as a phrase, but is stored in its own list.
export type Kind = 'phrase' | 'word'

const STORAGE_KEYS = { phrase: 'ten-minutes.phrases', word: 'ten-minutes.words' }

// Throws on damaged data, so that the next save cannot overwrite it.
export function loadPhrases(kind: Kind = 'phrase'): Phrase[] {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS[kind]) ?? '[]')
}

// Applies the change to what is stored now, so phrases saved in another tab are kept.
// Returns null when the phrases cannot be read or the browser refuses to store them.
export function updatePhrases(change: (phrases: Phrase[]) => Phrase[], kind: Kind = 'phrase'): Phrase[] | null {
  try {
    const phrases = change(loadPhrases(kind))
    localStorage.setItem(STORAGE_KEYS[kind], JSON.stringify(phrases))
    return phrases
  } catch {
    return null
  }
}
