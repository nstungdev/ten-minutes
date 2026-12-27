import Papa from 'papaparse'
import type { Phrase } from './phraseStorage.ts'

export type CsvRow = Omit<Phrase, 'id'>

function countPairs(data: string[][]) {
  return data.filter((cells) => cells.filter((cell) => cell.trim()).length === 2).length
}

// Reads two columns, phrase then meaning. One bad row refuses the whole file.
export function parsePhraseCsv(bytes: BufferSource): { rows: CsvRow[] } | { error: string } {
  let csv: string
  try {
    csv = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return { error: 'This is not a readable CSV file. Save it as "CSV UTF-8" and try again.' }
  }

  // Papa Parse guesses the separator wrongly when phrases contain commas, so pick the one that fits most rows.
  const results = [',', ';', '\t'].map((delimiter) => Papa.parse<string[]>(csv, { delimiter }))
  const mostPairs = Math.max(...results.map(({ data }) => countPairs(data)))
  const [{ data, errors }, tied] = results.filter(({ data }) => countPairs(data) === mostPairs)
  if (tied && mostPairs > 0) {
    return { error: 'It is unclear what separates the columns. Add a first row with phrase and meaning.' }
  }
  if (errors.some((error) => error.type === 'Quotes')) {
    return { error: 'This is not a readable CSV file. Check the quotes.' }
  }

  const rows: CsvRow[] = []
  for (const [index, cells] of data.entries()) {
    const [text, meaning = '', ...others] = cells.map((cell) => cell.trim())
    const isHeader = index === 0 && text.toLowerCase() === 'phrase' && meaning.toLowerCase() === 'meaning'
    if (isHeader || cells.every((cell) => !cell.trim())) continue

    if (!text) return { error: `Row ${index + 1} has no phrase.` }
    if (!meaning) return { error: `Row ${index + 1} has no meaning.` }
    if (others.some(Boolean)) {
      return { error: `Row ${index + 1} has more than two columns. Put quotes around text that contains the separator.` }
    }
    rows.push({ text, meaning })
  }
  return rows.length > 0 ? { rows } : { error: 'The file has no phrases.' }
}
