import { Button, Stack, Text } from '@mantine/core'
import type { Lists } from './accountStorage.ts'

type Props = {
  browserLists: Lists
  // The entries of this browser that the account does not have.
  missing: Lists
  // Whether all changes have reached the account.
  saved: boolean
  copying: 'no' | 'reading' | 'failed'
  onCopy: () => void
}

function count(number: number, noun: string) {
  return `${number} ${noun}${number === 1 ? '' : 's'}`
}

function CopyToAccount({ browserLists, missing, saved, copying, onCopy }: Readonly<Props>) {
  const { phrase, word } = browserLists
  const missingCount = missing.phrase.length + missing.word.length
  if (phrase.length + word.length === 0) return null

  return (
    <Stack gap="xs">
      <Text>
        This browser has {count(phrase.length, 'phrase')} and {count(word.length, 'word')}.{' '}
        {missingCount > 0 && `${missingCount} ${missingCount === 1 ? 'is' : 'are'} not in your account yet.`}
        {/* Copied entries count only after they have arrived. */}
        {missingCount === 0 && saved && 'All are in your account.'}
      </Text>
      {copying === 'failed' && <Text c="var(--mantine-color-error)" role="alert">Could not copy. Check your connection, or try again later.</Text>}
      {missingCount > 0 && <Button variant="default" size="lg" disabled={!saved} loading={copying === 'reading'} onClick={onCopy}>Copy to my account</Button>}
    </Stack>
  )
}

export default CopyToAccount
