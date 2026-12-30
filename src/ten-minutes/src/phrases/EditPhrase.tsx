import { Button } from '@mantine/core'
import { useState } from 'react'
import PhraseDialog from './PhraseDialog.tsx'
import type { Kind, Phrase, WordDetails } from './phraseStorage.ts'

type Props = {
  kind?: Kind
  phrase: Phrase
  onEdit: (id: string, text: string, meaning: string, details: WordDetails) => boolean
}

function EditPhrase({ kind = 'phrase', phrase, onEdit }: Readonly<Props>) {
  const [opened, setOpened] = useState(false)

  return (
    <>
      <Button variant="default" size="md" onClick={() => setOpened(true)}>Edit</Button>
      <PhraseDialog
        title={`Edit ${kind}`}
        kind={kind}
        phrase={phrase}
        opened={opened}
        onClose={() => setOpened(false)}
        onSave={(text, meaning, details) => onEdit(phrase.id, text, meaning, details)}
      />
    </>
  )
}

export default EditPhrase
