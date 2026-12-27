import { expect, test } from 'vitest'
import { searchPhrases } from './searchPhrases.ts'

const phrases = [
  { id: '1', text: 'Call it a day', meaning: 'nghỉ tay' },
  { id: '2', text: 'I should get going.', meaning: 'Mình phải đi rồi.' },
  { id: '3', text: "How's it going?", meaning: 'Đạo này thế nào?' },
]

test.each([
  { search: 'a day', found: ['1'], rule: 'part of a phrase' },
  { search: 'GOING', found: ['2', '3'], rule: 'any letter case' },
  { search: 'nghỉ tay', found: ['1'], rule: 'part of a meaning' },
  { search: 'nghi tay', found: ['1'], rule: 'a meaning without accents' },
  { search: 'di roi', found: ['2'], rule: 'd for đ' },
  { search: 'dao', found: ['3'], rule: 'd for Đ' },
  { search: 'nghỉ tay'.normalize('NFD'), found: ['1'], rule: 'accents typed as separate characters' },
  { search: 'how’s', found: ['3'], rule: 'a curly apostrophe' },
  { search: '  call ', found: ['1'], rule: 'spaces around the text' },
  { search: '  ', found: ['1', '2', '3'], rule: 'no text' },
  { search: 'break the ice', found: [], rule: 'nothing' },
])('finds $rule', ({ search, found }) => {
  expect(searchPhrases(phrases, search).map((phrase) => phrase.id)).toEqual(found)
})
