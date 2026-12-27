import { Alert, Button, Group, Stack, TextInput } from '@mantine/core'
import { useState, type SubmitEvent } from 'react'
import type { Phrase } from './phraseStorage.ts'

type Props = {
  phrase?: Phrase
  onSave: (text: string, meaning: string) => boolean
  onCancel?: () => void
}

function PhraseForm({ phrase, onSave, onCancel }: Readonly<Props>) {
  const [text, setText] = useState(phrase?.text ?? '')
  const [meaning, setMeaning] = useState(phrase?.meaning ?? '')
  const [textError, setTextError] = useState('')
  const [meaningError, setMeaningError] = useState('')
  const [saveFailed, setSaveFailed] = useState(false)

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    const newText = text.trim()
    const newMeaning = meaning.trim()
    setTextError(newText ? '' : 'Enter a phrase.')
    setMeaningError(newMeaning ? '' : 'Enter a meaning.')
    setSaveFailed(false)
    if (!newText || !newMeaning) return

    const saved = onSave(newText, newMeaning)
    setSaveFailed(!saved)
    if (!saved || phrase) return

    setText('')
    setMeaning('')
  }

  return (
    <form onSubmit={handleSubmit}>
      <Stack>
        <TextInput
          label="Phrase"
          size="lg"
          value={text}
          onChange={(event) => setText(event.target.value)}
          error={textError}
          errorProps={{ role: 'alert' }}
        />
        <TextInput
          label="Meaning"
          size="lg"
          value={meaning}
          onChange={(event) => setMeaning(event.target.value)}
          error={meaningError}
          errorProps={{ role: 'alert' }}
        />
        {saveFailed && (
          <Alert color="red">Could not save. The browser refused to store the phrase.</Alert>
        )}
        <Group grow>
          {onCancel && <Button variant="default" size="lg" onClick={onCancel}>Cancel</Button>}
          <Button type="submit" size="lg">Save</Button>
        </Group>
      </Stack>
    </form>
  )
}

export default PhraseForm
