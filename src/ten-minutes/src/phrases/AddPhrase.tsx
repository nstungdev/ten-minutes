import { Button } from '@mantine/core'
import { useState } from 'react'
import PhraseDialog from './PhraseDialog.tsx'

type Props = {
  onAdd: (text: string, meaning: string) => boolean
}

function AddPhrase({ onAdd }: Readonly<Props>) {
  const [opened, setOpened] = useState(false)

  return (
    <>
      <Button size="md" flex={1} onClick={() => setOpened(true)}>Add phrase</Button>
      <PhraseDialog title="Add phrase" opened={opened} onClose={() => setOpened(false)} onSave={onAdd} />
    </>
  )
}

export default AddPhrase
