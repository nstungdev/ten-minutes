import { Group, Modal, Paper, Stack, Text } from '@mantine/core'
import { useRef, useState } from 'react'
import DeletePhrase from './DeletePhrase.tsx'
import EditPhrase from './EditPhrase.tsx'
import type { Kind, Phrase, WordDetails } from './phraseStorage.ts'

type Props = {
  kind?: Kind
  phrase: Phrase
  onEdit: (id: string, text: string, meaning: string, details: WordDetails) => boolean
  onDelete?: (id: string) => boolean
}

function PhraseCard({ kind, phrase, onEdit, onDelete }: Readonly<Props>) {
  const [opened, setOpened] = useState(false)
  const card = useRef<HTMLButtonElement>(null)

  return (
    // The stack lets only the top dialog react to Escape. The edit and delete dialogs join it with their stackId.
    <Modal.Stack>
      <Paper
        component="button"
        ref={card}
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpened(true)}
        withBorder
        radius="md"
        p="sm"
        w="100%"
        h="100%"
        ta="left"
        style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', overflowWrap: 'anywhere' }}
      >
        <Text component="span" fw={600} lineClamp={2}>{phrase.text}</Text>
        <Text component="span" c="dimmed" lineClamp={2}>{phrase.meaning}</Text>
      </Paper>
      <Modal
        stackId="details"
        opened={opened}
        onClose={() => setOpened(false)}
        // A stacked dialog does not give focus back when it closes.
        onExitTransitionEnd={() => card.current?.focus({ preventScroll: true })}
        title={kind === 'word' ? 'Word details' : 'Phrase details'}
        closeButtonProps={{ 'aria-label': 'Close', size: 44 }}
        centered
      >
        <Stack style={{ overflowWrap: 'anywhere' }}>
          <Text fw={600} size="lg">{phrase.text}</Text>
          {phrase.pronunciation && <Text>{phrase.pronunciation}</Text>}
          {phrase.partOfSpeech && <Text c="dimmed">{phrase.partOfSpeech}</Text>}
          <Text>{phrase.meaning}</Text>
          {phrase.example && <Text fs="italic">{phrase.example}</Text>}
          <Group grow>
            <EditPhrase kind={kind} phrase={phrase} onEdit={onEdit} />
            {onDelete && <DeletePhrase phrase={phrase} onDelete={onDelete} />}
          </Group>
        </Stack>
      </Modal>
    </Modal.Stack>
  )
}

export default PhraseCard
