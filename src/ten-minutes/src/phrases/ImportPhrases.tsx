import { Alert, Button, FileButton, Stack, Text } from '@mantine/core'
import { useRef, useState } from 'react'
import { parsePhraseCsv, type CsvRow } from './parsePhraseCsv.ts'

type Props = {
  // Returns how many were new, or null when they could not be stored.
  onImport: (rows: CsvRow[]) => number | null
}

function ImportPhrases({ onImport }: Readonly<Props>) {
  const [result, setResult] = useState<{ message: string; failed: boolean } | null>(null)
  const resetRef = useRef<() => void>(null)

  async function importFile(file: File | null) {
    if (!file) return
    const bytes = await file.arrayBuffer().catch(() => null)
    resetRef.current?.() // Lets the same file be chosen again after fixing it.
    const parsed = bytes ? parsePhraseCsv(bytes) : { error: 'The file could not be opened.' }
    const added = 'rows' in parsed ? onImport(parsed.rows) : null
    if ('rows' in parsed && added !== null) {
      setResult({ message: `Phrases added: ${added}. Already in the list: ${parsed.rows.length - added}.`, failed: false })
    } else {
      const reason = 'error' in parsed ? parsed.error : 'The browser refused to store the phrases.'
      setResult({ message: `Nothing was imported. ${reason}`, failed: true })
    }
  }

  return (
    <Stack gap="xs" mb="lg">
      <FileButton onChange={importFile} accept=".csv,text/csv" resetRef={resetRef}>
        {(props) => <Button {...props} variant="default" size="md">Import CSV</Button>}
      </FileButton>
      <Text c="dimmed" size="sm" ta="center">Two columns: phrase, meaning</Text>
      {result && <Alert color={result.failed ? 'red' : 'green'} role={result.failed ? 'alert' : 'status'}>{result.message}</Alert>}
    </Stack>
  )
}

export default ImportPhrases
