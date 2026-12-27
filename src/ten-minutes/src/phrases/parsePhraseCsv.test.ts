import { expect, test } from 'vitest'
import { parsePhraseCsv } from './parsePhraseCsv.ts'

function parse(csv: string) {
  return parsePhraseCsv(new TextEncoder().encode(csv))
}

test.each([
  ['comma', 'Phrase, Meaning\n"by the way, ...","nhân tiện, ..."\n\n say "hi" , chào "bạn" \n'],
  ['semicolon', '\uFEFFby the way, ...;nhân tiện, ...\r\n"say ""hi""";"chào ""bạn"""\r\n;\r\n'],
  ['semicolon, with a header', 'phrase;meaning\nby the way, ...;nhân tiện, ...\nsay "hi";chào "bạn"'],
  ['tab', 'by the way, ...\tnhân tiện, ...\nsay "hi"\tchào "bạn"'],
])('reads a file separated by %s', (_name, csv) => {
  expect(parse(csv)).toEqual({
    rows: [
      { text: 'by the way, ...', meaning: 'nhân tiện, ...' },
      { text: 'say "hi"', meaning: 'chào "bạn"' },
    ],
  })
})

test.each([
  ['phrase,meaning\na,b\n\n ,c', 'Row 4 has no phrase.'],
  ['a,b\nc,', 'Row 2 has no meaning.'],
  ['a,b\nc', 'Row 2 has no meaning.'],
  ['a;b\nc, d;e, f\ng;', 'Row 3 has no meaning.'],
  ['by the way, hi;nhân tiện\nwell, ok;ừ thì', 'It is unclear what separates the columns. Add a first row with phrase and meaning.'],
  ['a,b,c', 'Row 1 has more than two columns. Put quotes around text that contains the separator.'],
  ['a,"b\nc,d', 'This is not a readable CSV file. Check the quotes.'],
  ['phrase,meaning\n', 'The file has no phrases.'],
])('refuses %j', (csv, error) => {
  expect(parse(csv)).toEqual({ error })
})

test('refuses a file that is not UTF-8', () => {
  expect(parsePhraseCsv(new Uint8Array([0x61, 0x2c, 0xe9]))).toEqual({
    error: 'This is not a readable CSV file. Save it as "CSV UTF-8" and try again.',
  })
})
