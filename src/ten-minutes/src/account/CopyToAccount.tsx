import { Button, Stack, Text } from '@mantine/core'
import type { Lists } from './accountStorage.ts'

type Props = {
  browserLists: Lists
  // The entries of this browser that the account does not have.
  missing: Lists
  // Whether some changes have not reached the account yet.
  unsaved: boolean
  onCopy: () => void
}

function count(number: number, noun: string) {
  return `${number} ${noun}${number === 1 ? '' : 's'}`
}

function CopyToAccount({ browserLists, missing, unsaved, onCopy }: Readonly<Props>) {
  const { phrase, word } = browserLists
  const missingCount = missing.phrase.length + missing.word.length
  if (phrase.length + word.length === 0) return null
  // Copied entries count as in the account only after they have arrived.
  if (missingCount === 0 && unsaved) return null

  return (
    <Stack gap="xs">
      <Text>
        This browser has {count(phrase.length, 'phrase')} and {count(word.length, 'word')}.{' '}
        {missingCount === 0 ? 'All are in your account.' : `${missingCount} ${missingCount === 1 ? 'is' : 'are'} not in your account yet.`}
      </Text>
      {missingCount > 0 && <Button variant="default" size="lg" onClick={onCopy}>Copy to my account</Button>}
    </Stack>
  )
}

export default CopyToAccount
