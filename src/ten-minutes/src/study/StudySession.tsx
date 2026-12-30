import { Alert, Button, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { useRef, useState } from 'react'
import type { Kind, Phrase } from '../phrases/phraseStorage.ts'
import { duePhrases, nextDueDate } from './schedule.ts'

type Props = {
  kind: Kind
  phrases: Phrase[]
  sessionSize: number
  onMark: (id: string, remembered: boolean) => boolean
  onClose: () => void
}

function startQueue(phrases: Phrase[], size: number) {
  return duePhrases(phrases).slice(0, size).map((phrase) => phrase.id)
}

function formatDate(date: string) {
  return new Date(`${date}T00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

function StudySession({ kind, phrases, sessionSize, onMark, onClose }: Readonly<Props>) {
  const [queue, setQueue] = useState(() => startQueue(phrases, sessionSize))
  const [flipped, setFlipped] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  // From the top of the last card to the bottom of the pressed button.
  const [usedHeight, setUsedHeight] = useState(0)
  const card = useRef<HTMLButtonElement>(null)

  // Skips phrases that were deleted in another tab.
  const left = queue.map((id) => phrases.find((phrase) => phrase.id === id)).filter((phrase) => phrase !== undefined)
  const phrase = left.at(0)
  const dueCount = duePhrases(phrases).length
  const nextDate = nextDueDate(phrases)

  function mark(id: string, remembered: boolean, button: HTMLElement) {
    const saved = onMark(id, remembered)
    setSaveFailed(!saved)
    if (!saved) return
    const others = queue.filter((queued) => queued !== id)
    setQueue(remembered ? others : [...others, id])
    setFlipped(false)
    setUsedHeight(button.getBoundingClientRect().bottom - card.current!.getBoundingClientRect().top)
    // The pressed button disappears, so move the focus to the next card.
    card.current?.focus()
  }

  return (
    <Stack>
      {/* Beside the app name, away from the Study button, so that a double tap on one does not press the other. */}
      <Button variant="subtle" size="md" px="xs" pos="absolute" top={0} left={8} aria-label={`Back to ${kind}s`} onClick={onClose}>
        Back
      </Button>
      <Title order={2} size="h4" ta="center" lh="42px">{phrase ? `Study · ${left.length} left` : 'Study'}</Title>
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
              {flipped ? (
                <>
                  {phrase.pronunciation && <Text component="span" inherit display="block">{phrase.pronunciation}</Text>}
                  {phrase.partOfSpeech && <Text component="span" inherit display="block" c="dimmed">{phrase.partOfSpeech}</Text>}
                  {phrase.meaning}
                  {phrase.example && <Text component="span" inherit display="block" mt="md" fs="italic">{phrase.example}</Text>}
                </>
              ) : 'Press to see the meaning'}
            </Text>
          </Paper>
          {saveFailed && <Alert color="red" role="alert">Could not save. The browser refused to store your answer.</Alert>}
          {/* Below the card and only after a flip, so that a double tap cannot mark a phrase by accident. */}
          {flipped && (
            <Group grow>
              <Button variant="default" size="lg" onClick={(event) => mark(phrase.id, false, event.currentTarget)}>Forgot</Button>
              <Button size="lg" onClick={(event) => mark(phrase.id, true, event.currentTarget)}>Remembered</Button>
            </Group>
          )}
        </>
      ) : (
        <>
          {/* Keeps "Study more" below the button that was just pressed, so that a double tap does not press it. */}
          <Stack mih={dueCount > 0 ? usedHeight : 240} justify={dueCount > 0 ? 'flex-end' : 'center'} gap="xs" ta="center" role="status">
            {dueCount > 0 ? (
              <Text>Session finished. {dueCount === 1 ? `1 more ${kind} is` : `${dueCount} more ${kind}s are`} due today.</Text>
            ) : (
              <>
                <Text>No {kind}s are due today.</Text>
                {nextDate && <Text c="dimmed">Next due: {formatDate(nextDate)}</Text>}
              </>
            )}
          </Stack>
          {dueCount > 0 && <Button size="lg" onClick={() => setQueue(startQueue(phrases, sessionSize))}>Study more</Button>}
        </>
      )}
    </Stack>
  )
}

export default StudySession
