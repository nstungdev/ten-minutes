import { Alert, Button, Paper, Stack, TextInput } from '@mantine/core'
import { useState, type SubmitEvent } from 'react'

type Props = {
  onSave: (text: string, meaning: string) => boolean
}

function PhraseForm({ onSave }: Props) {
  const [text, setText] = useState('')
  const [meaning, setMeaning] = useState('')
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
    if (!saved) return

    setText('')
    setMeaning('')
  }

  return (
    <Paper component="form" onSubmit={handleSubmit} withBorder shadow="sm" radius="md" p="md" w="calc(100% - 2rem)" maw={480} mx="auto" mb="lg" ta="left">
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
        <Button type="submit" size="lg">Save</Button>
      </Stack>
    </Paper>
  )
}

export default PhraseForm
