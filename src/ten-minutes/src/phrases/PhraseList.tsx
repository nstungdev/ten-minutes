import { Box, Group, Paper, Stack, Text } from '@mantine/core'
import DeletePhrase from './DeletePhrase.tsx'
import type { Phrase } from './phraseStorage.ts'

type Props = {
  phrases: Phrase[]
  onDelete: (id: string) => boolean
}

function PhraseList({ phrases, onDelete }: Readonly<Props>) {
  if (phrases.length === 0) {
    return <Text c="dimmed" ta="center">No phrases yet.</Text>
  }

  return (
    // Safari drops the list role when the bullets are hidden, so set it for VoiceOver.
    <Stack component="ul" role="list" gap="sm" m={0} p={0} style={{ listStyle: 'none' }}>
      {phrases.map((phrase) => (
        <Paper key={phrase.id} component="li" withBorder radius="md" p="md" style={{ overflowWrap: 'anywhere' }}>
          <Group wrap="nowrap" align="flex-start" justify="space-between">
            <Box miw={0}>
              <Text fw={600}>{phrase.text}</Text>
              <Text c="dimmed">{phrase.meaning}</Text>
            </Box>
            <DeletePhrase phrase={phrase} onDelete={onDelete} />
          </Group>
        </Paper>
      ))}
    </Stack>
  )
}

export default PhraseList
