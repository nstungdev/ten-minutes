import { Alert, Button, Group, Modal, Stack, Text } from '@mantine/core'
import { useState } from 'react'
import type { Kind, Phrase } from './phraseStorage.ts'

type Props = {
  kind?: Kind
  phrase: Phrase
  onDelete: (id: string) => boolean
}

function DeletePhrase({ kind = 'phrase', phrase, onDelete }: Readonly<Props>) {
  const [opened, setOpened] = useState(false)
  const [deleteFailed, setDeleteFailed] = useState(false)

  function open() {
    setDeleteFailed(false)
    setOpened(true)
  }

  function close() {
    setOpened(false)
  }

  return (
    <>
      <Button variant="default" c="var(--mantine-color-error)" size="md" onClick={open}>Delete</Button>
      <Modal stackId="delete" opened={opened} onClose={close} title={`Delete this ${kind}?`} withCloseButton={false} centered>
        <Stack>
          <Text fw={600} style={{ overflowWrap: 'anywhere' }}>{phrase.text}</Text>
          {deleteFailed && (
            <Alert color="red">Could not delete. The browser refused to store the change.</Alert>
          )}
          <Group grow>
            <Button variant="default" size="md" onClick={close} data-autofocus>Cancel</Button>
            {/* Mantine's default red is below 4.5:1 contrast with white text. */}
            <Button color="red.9" size="md" onClick={() => setDeleteFailed(!onDelete(phrase.id))}>Delete</Button>
          </Group>
        </Stack>
      </Modal>
    </>
  )
}

export default DeletePhrase
