import { Button } from '@mantine/core'
import { useState } from 'react'
import PhraseDialog from './PhraseDialog.tsx'
import type { Phrase } from './phraseStorage.ts'

type Props = {
  phrase: Phrase
  onEdit: (id: string, text: string, meaning: string) => boolean
}

function EditPhrase({ phrase, onEdit }: Readonly<Props>) {
  const [opened, setOpened] = useState(false)

  return (
    <>
      <Button variant="default" size="md" onClick={() => setOpened(true)}>Edit</Button>
      <PhraseDialog
        title="Edit phrase"
        phrase={phrase}
        opened={opened}
        onClose={() => setOpened(false)}
        onSave={(text, meaning) => onEdit(phrase.id, text, meaning)}
      />
    </>
  )
}

export default EditPhrase
