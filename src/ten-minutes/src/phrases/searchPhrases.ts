import type { Phrase } from './phraseStorage.ts'

// Drops what should not matter in a search: letter case, accents, and the curly apostrophes phones type.
function simplify(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .replace(/[‘’]/g, "'")
}

export function searchPhrases(phrases: Phrase[], search: string) {
  const wanted = simplify(search.trim())
  return phrases.filter(({ text, meaning }) => simplify(text).includes(wanted) || simplify(meaning).includes(wanted))
}
