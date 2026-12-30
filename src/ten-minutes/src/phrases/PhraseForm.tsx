import { Alert, Button, Group, NativeSelect, Stack, TextInput } from '@mantine/core'
import { useState, type SubmitEvent } from 'react'
import { PARTS_OF_SPEECH, type Kind, type Phrase, type WordDetails } from './phraseStorage.ts'

type Props = {
  kind?: Kind
  phrase?: Phrase
  onSave: (text: string, meaning: string, details: WordDetails) => boolean
  onCancel: () => void
}

function PhraseForm({ kind = 'phrase', phrase, onSave, onCancel }: Readonly<Props>) {
  const [text, setText] = useState(phrase?.text ?? '')
  const [meaning, setMeaning] = useState(phrase?.meaning ?? '')
  const [pronunciation, setPronunciation] = useState(phrase?.pronunciation ?? '')
  const [partOfSpeech, setPartOfSpeech] = useState(phrase?.partOfSpeech ?? '')
  const [example, setExample] = useState(phrase?.example ?? '')
  const [textError, setTextError] = useState('')
  const [meaningError, setMeaningError] = useState('')
  const [saveFailed, setSaveFailed] = useState(false)

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    const newText = text.trim()
    const newMeaning = meaning.trim()
    setTextError(newText ? '' : `Enter a ${kind}.`)
    setMeaningError(newMeaning ? '' : 'Enter a meaning.')
    setSaveFailed(false)
    if (!newText || !newMeaning) return

    const details = {
      pronunciation: pronunciation.trim() || undefined,
      partOfSpeech: partOfSpeech || undefined,
      example: example.trim() || undefined,
    }
    setSaveFailed(!onSave(newText, newMeaning, details))
  }

  return (
    <form onSubmit={handleSubmit}>
      <Stack>
        <TextInput
          label={kind === 'word' ? 'Word' : 'Phrase'}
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
        {kind === 'word' && (
          <>
            <TextInput
              label="Pronunciation (optional)"
              size="lg"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              value={pronunciation}
              onChange={(event) => setPronunciation(event.target.value)}
            />
            <NativeSelect
              label="Part of speech (optional)"
              size="lg"
              data={['', ...PARTS_OF_SPEECH]}
              value={partOfSpeech}
              onChange={(event) => setPartOfSpeech(event.target.value)}
            />
            <TextInput
              label="Example (optional)"
              size="lg"
              value={example}
              onChange={(event) => setExample(event.target.value)}
            />
          </>
        )}
        {saveFailed && (
          <Alert color="red">Could not save. The browser refused to store the {kind}.</Alert>
        )}
        <Group grow>
          <Button variant="default" size="lg" onClick={onCancel}>Cancel</Button>
          <Button type="submit" size="lg">Save</Button>
        </Group>
      </Stack>
    </form>
  )
}

export default PhraseForm
