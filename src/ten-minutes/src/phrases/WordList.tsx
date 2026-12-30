import { SimpleGrid, Text } from '@mantine/core'
import PhraseCard from './PhraseCard.tsx'
import type { Phrase } from './phraseStorage.ts'

type Props = {
  words: Phrase[]
}

function WordList({ words }: Readonly<Props>) {
  if (words.length === 0) {
    return <Text c="dimmed" ta="center">No words yet.</Text>
  }

  return (
    // Safari drops the list role when the bullets are hidden, so set it for VoiceOver.
    <SimpleGrid component="ul" role="list" cols={2} spacing="sm" m={0} p={0} style={{ listStyle: 'none' }}>
      {words.map((word) => (
        <li key={word.id}>
          <PhraseCard kind="word" phrase={word} />
        </li>
      ))}
    </SimpleGrid>
  )
}

export default WordList
