import { ActionIcon } from '@mantine/core'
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
      <ActionIcon variant="subtle" color="gray" c="dimmed" size={44} aria-label={`Edit ${phrase.text}`} onClick={() => setOpened(true)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4" />
        </svg>
      </ActionIcon>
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
