import { Button, Stack, Text } from '@mantine/core'
import { useState } from 'react'
import type { Lists } from './accountStorage.ts'

type Props = {
  browserLists: Lists
  // The entries of this browser that the account does not have.
  missing: Lists
  // Whether all changes have reached the account.
  saved: boolean
  // Returns false when nothing could be copied.
  onCopy: () => Promise<boolean>
}

function count(number: number, noun: string) {
  return `${number} ${noun}${number === 1 ? '' : 's'}`
}

function CopyToAccount({ browserLists, missing, saved, onCopy }: Readonly<Props>) {
  const [copying, setCopying] = useState(false)
  const [failed, setFailed] = useState(false)
  const { phrase, word } = browserLists
  const missingCount = missing.phrase.length + missing.word.length
  if (phrase.length + word.length === 0) return null
  // Copied entries count as in the account only after they have arrived. Until then, the dialog says that they are not saved.
  if (!saved) return null

  async function copy() {
    setFailed(false)
    setCopying(true)
    setFailed(!(await onCopy()))
    setCopying(false)
  }

  return (
    <Stack gap="xs">
      <Text>
        This browser has {count(phrase.length, 'phrase')} and {count(word.length, 'word')}.{' '}
        {missingCount === 0 ? 'All are in your account.' : `${missingCount} ${missingCount === 1 ? 'is' : 'are'} not in your account yet.`}
      </Text>
      {failed && <Text c="var(--mantine-color-error)" role="alert">Could not copy. Check your connection, or try again later.</Text>}
      {missingCount > 0 && <Button variant="default" size="lg" loading={copying} onClick={copy}>Copy to my account</Button>}
    </Stack>
  )
}

export default CopyToAccount
