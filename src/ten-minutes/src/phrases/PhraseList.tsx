import { SimpleGrid, Text } from '@mantine/core'
import PhraseCard from './PhraseCard.tsx'
import type { Phrase } from './phraseStorage.ts'

type Props = {
  phrases: Phrase[]
  onEdit: (id: string, text: string, meaning: string) => boolean
  onDelete: (id: string) => boolean
}

function PhraseList({ phrases, onEdit, onDelete }: Readonly<Props>) {
  if (phrases.length === 0) {
    return <Text c="dimmed" ta="center">No phrases yet.</Text>
  }

  return (
    // Safari drops the list role when the bullets are hidden, so set it for VoiceOver.
    <SimpleGrid component="ul" role="list" cols={2} spacing="sm" m={0} p={0} style={{ listStyle: 'none' }}>
      {phrases.map((phrase) => (
        <li key={phrase.id}>
          <PhraseCard phrase={phrase} onEdit={onEdit} onDelete={onDelete} />
        </li>
      ))}
    </SimpleGrid>
  )
}

export default PhraseList
