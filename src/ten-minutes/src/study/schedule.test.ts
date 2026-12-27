import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Phrase } from '../phrases/phraseStorage.ts'
import { duePhrases, isDue, markPhrase, nextDueDate } from './schedule.ts'

const newPhrase: Phrase = { id: '1', text: 'call it a day', meaning: 'nghỉ tay' }

beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 0, 30, 23, 30) }))
afterEach(() => vi.useRealTimers())

test('puts the longest overdue phrases first and new ones last, and finds the next due date', () => {
  const phrases = [undefined, '2026-01-30', '2026-02-03', '2026-01-02', undefined, '2026-01-31'].map((dueDate, i) => ({ ...newPhrase, id: `${i}`, dueDate }))

  expect(duePhrases(phrases).map((phrase) => phrase.id)).toEqual(['3', '1', '0', '4'])
  expect(nextDueDate(phrases.filter((phrase) => !isDue(phrase)))).toBe('2026-01-31')
  expect(nextDueDate([])).toBeUndefined()
})

test('waits 1, 3, 7, 14, then 30 days when remembered each time', () => {
  let phrase = newPhrase
  const dueDates = Array.from({ length: 6 }, () => {
    phrase = markPhrase(phrase, true)
    expect(isDue(phrase)).toBe(false)
    vi.setSystemTime(new Date(`${phrase.dueDate}T00:00`))
    expect(isDue(phrase)).toBe(true)
    return phrase.dueDate
  })

  expect(dueDates).toEqual(['2026-01-31', '2026-02-03', '2026-02-10', '2026-02-24', '2026-03-26', '2026-04-25'])
})

test('does not move on twice when a phrase was already remembered in another tab', () => {
  const remembered = markPhrase(newPhrase, true)

  expect(markPhrase(remembered, true)).toEqual(remembered)
})

test('starts again at 1 day after a phrase is forgotten', () => {
  const forgotten = markPhrase({ ...newPhrase, timesRemembered: 4, dueDate: '2026-01-30' }, false)

  expect(isDue(forgotten)).toBe(true)
  expect(markPhrase(forgotten, true).dueDate).toBe('2026-01-31')
})
