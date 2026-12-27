import { ActionIcon, Modal } from '@mantine/core'
import { useState } from 'react'
import PhraseForm from './PhraseForm.tsx'
import type { Phrase } from './phraseStorage.ts'

type Props = {
  phrase: Phrase
  onEdit: (id: string, text: string, meaning: string) => boolean
}

function EditPhrase({ phrase, onEdit }: Readonly<Props>) {
  const [opened, setOpened] = useState(false)

  function close() {
    setOpened(false)
  }

  function save(text: string, meaning: string) {
    const saved = onEdit(phrase.id, text, meaning)
    if (saved) close()
    return saved
  }

  return (
    <>
      <ActionIcon variant="subtle" color="gray" c="dimmed" size={44} aria-label={`Edit ${phrase.text}`} onClick={() => setOpened(true)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4" />
        </svg>
      </ActionIcon>
      {/* A tap outside does not close it, so typed text is not lost by accident. */}
      <Modal opened={opened} onClose={close} title="Edit phrase" withCloseButton={false} closeOnClickOutside={false}>
        <PhraseForm phrase={phrase} onSave={save} onCancel={close} />
      </Modal>
    </>
  )
}

export default EditPhrase
