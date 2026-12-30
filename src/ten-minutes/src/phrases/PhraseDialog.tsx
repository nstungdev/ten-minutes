import { Modal } from '@mantine/core'
import PhraseForm from './PhraseForm.tsx'
import type { Kind, Phrase, WordDetails } from './phraseStorage.ts'

type Props = {
  title: string
  kind?: Kind
  phrase?: Phrase
  opened: boolean
  onClose: () => void
  onSave: (text: string, meaning: string, details: WordDetails) => boolean
}

function PhraseDialog({ title, kind, phrase, opened, onClose, onSave }: Readonly<Props>) {
  function save(text: string, meaning: string, details: WordDetails) {
    // The form can still be pressed during the closing animation.
    if (!opened) return true
    const saved = onSave(text, meaning, details)
    if (saved) onClose()
    return saved
  }

  return (
    // A tap outside does not close it, so typed text is not lost by accident.
    <Modal stackId="edit" opened={opened} onClose={onClose} title={title} withCloseButton={false} closeOnClickOutside={false}>
      <PhraseForm kind={kind} phrase={phrase} onSave={save} onCancel={onClose} />
    </Modal>
  )
}

export default PhraseDialog
