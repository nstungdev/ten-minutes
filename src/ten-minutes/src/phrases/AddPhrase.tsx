import { Button } from '@mantine/core'
import { useState } from 'react'
import PhraseDialog from './PhraseDialog.tsx'
import type { Kind, WordDetails } from './phraseStorage.ts'

type Props = {
  kind?: Kind
  onAdd: (text: string, meaning: string, details: WordDetails) => boolean
}

function AddPhrase({ kind = 'phrase', onAdd }: Readonly<Props>) {
  const [opened, setOpened] = useState(false)

  return (
    <>
      <Button size="md" flex={1} onClick={() => setOpened(true)}>Add {kind}</Button>
      <PhraseDialog title={`Add ${kind}`} kind={kind} opened={opened} onClose={() => setOpened(false)} onSave={onAdd} />
    </>
  )
}

export default AddPhrase
