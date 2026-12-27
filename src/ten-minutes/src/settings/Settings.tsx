import { ActionIcon, Button, Group, Modal, Stack, TextInput } from '@mantine/core'
import { useState, type SubmitEvent } from 'react'
import { isSessionSize } from './settingsStorage.ts'

type Props = {
  sessionSize: number
  onSave: (sessionSize: number) => boolean
}

function Settings({ sessionSize, onSave }: Readonly<Props>) {
  const [opened, setOpened] = useState(false)
  const [size, setSize] = useState('')
  const [error, setError] = useState('')

  function open() {
    setSize(String(sessionSize))
    setError('')
    setOpened(true)
  }

  function save(event: SubmitEvent) {
    event.preventDefault()
    // The form can still be pressed during the closing animation.
    if (!opened) return
    if (!isSessionSize(Number(size))) {
      setError('Enter a whole number from 1 to 100.')
    } else if (!onSave(Number(size))) {
      setError('Could not save. The browser refused to store the setting.')
    } else {
      setOpened(false)
    }
  }

  return (
    <>
      <ActionIcon variant="subtle" color="gray" c="dimmed" size={44} pos="absolute" top={0} right={8} fz={28} aria-label="Settings" onClick={open}>
        {/* The second character asks for the plain symbol instead of the emoji. */}
        {'\u2699\uFE0E'}
      </ActionIcon>
      <Modal opened={opened} onClose={() => setOpened(false)} title="Settings" withCloseButton={false} closeOnClickOutside={false}>
        <form onSubmit={save}>
          <Stack>
            <TextInput
              label="Phrases per study session"
              size="lg"
              inputMode="numeric"
              autoComplete="off"
              value={size}
              onChange={(event) => setSize(event.target.value)}
              error={error}
              errorProps={{ role: 'alert' }}
            />
            <Group grow>
              <Button variant="default" size="lg" onClick={() => setOpened(false)}>Cancel</Button>
              <Button type="submit" size="lg">Save</Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </>
  )
}

export default Settings
