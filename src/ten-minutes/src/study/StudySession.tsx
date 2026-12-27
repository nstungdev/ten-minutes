import { Alert, Button, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { useRef, useState } from 'react'
import type { Phrase } from '../phrases/phraseStorage.ts'
import { isDue } from './schedule.ts'

type Props = {
  phrases: Phrase[]
  onMark: (id: string, remembered: boolean) => boolean
  onClose: () => void
}

function StudySession({ phrases, onMark, onClose }: Readonly<Props>) {
  const [queue, setQueue] = useState(() => phrases.filter(isDue).map((phrase) => phrase.id))
  const [flipped, setFlipped] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const card = useRef<HTMLButtonElement>(null)

  // Skips phrases that were deleted in another tab.
  const phrase = queue.map((id) => phrases.find((candidate) => candidate.id === id)).find(Boolean)

  function mark(id: string, remembered: boolean) {
    const saved = onMark(id, remembered)
    setSaveFailed(!saved)
    if (!saved) return
    const others = queue.filter((queued) => queued !== id)
    setQueue(remembered ? others : [...others, id])
    setFlipped(false)
    // The pressed button disappears, so move the focus to the next card.
    card.current?.focus()
  }

  return (
    <Stack>
      {/* Beside the app name, away from the Study button, so that a double tap on one does not press the other. */}
      <Button variant="subtle" size="md" px="xs" pos="absolute" top={0} left={8} aria-label="Back to phrases" onClick={onClose}>
        Back
      </Button>
      <Title order={2} size="h4" ta="center" lh="42px">Study</Title>
      {phrase ? (
        <>
          <Paper
            component="button"
            ref={card}
            type="button"
            autoFocus
            onClick={() => setFlipped(true)}
            withBorder
            radius="md"
            p="lg"
            mih={240}
            style={{ cursor: 'pointer', overflowWrap: 'anywhere' }}
          >
            <Text component="span" display="block" fw={600} size="xl" mb="md">{phrase.text}</Text>
            <Text component="span" display="block" size="lg" c={flipped ? undefined : 'dimmed'} aria-live="polite">
              {flipped ? phrase.meaning : 'Press to see the meaning'}
            </Text>
          </Paper>
          {saveFailed && <Alert color="red" role="alert">Could not save. The browser refused to store your answer.</Alert>}
          {/* Below the card and only after a flip, so that a double tap cannot mark a phrase by accident. */}
          {flipped && (
            <Group grow>
              <Button variant="default" size="lg" onClick={() => mark(phrase.id, false)}>Forgot</Button>
              <Button size="lg" onClick={() => mark(phrase.id, true)}>Remembered</Button>
            </Group>
          )}
        </>
      ) : (
        <Text ta="center" role="status">No phrases are due today.</Text>
      )}
    </Stack>
  )
}

export default StudySession
