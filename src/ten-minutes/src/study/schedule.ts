import type { Phrase } from '../phrases/phraseStorage.ts'

const INTERVALS_IN_DAYS = [1, 3, 7, 14, 30]

// Uses the device's calendar, so a phrase becomes due at midnight. The result can be compared as text.
function dateInDays(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const twoDigits = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`
}

export function isDue({ dueDate }: Phrase) {
  return !dueDate || dueDate <= dateInDays(0)
}

// Studied phrases come first, the longest overdue at the top, then new ones in list order.
export function duePhrases(phrases: Phrase[]) {
  const due = phrases.filter(isDue)
  const studied = due.filter((phrase) => phrase.dueDate)
  return [...studied.sort((a, b) => a.dueDate!.localeCompare(b.dueDate!)), ...due.filter((phrase) => !phrase.dueDate)]
}

export function nextDueDate(phrases: Phrase[]) {
  return phrases.map((phrase) => phrase.dueDate).filter((date) => date !== undefined).sort().at(0)
}

export function markPhrase(phrase: Phrase, remembered: boolean): Phrase {
  if (!remembered) return { ...phrase, timesRemembered: 0, dueDate: dateInDays(0) }
  // Already remembered in another tab.
  if (!isDue(phrase)) return phrase
  const times = phrase.timesRemembered ?? 0
  const interval = INTERVALS_IN_DAYS[Math.min(times, INTERVALS_IN_DAYS.length - 1)]
  return { ...phrase, timesRemembered: times + 1, dueDate: dateInDays(interval) }
}
