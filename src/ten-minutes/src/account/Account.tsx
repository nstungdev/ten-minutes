import { Button, Group, Modal, Stack, Text } from '@mantine/core'
import { useState, type ReactNode } from 'react'
import type { Auth } from './supabase.ts'
import type { Saving } from './useLists.ts'

type Props = {
  auth: Auth
  // The email of who is signed in.
  user: string
  saving: Saving
  onSaveAgain: () => void
  // Whether something in the children must finish before the dialog can be closed.
  busy: boolean
  // Shown below the buttons.
  children?: ReactNode
}

function Account({ auth, user, saving, onSaveAgain, busy, children }: Readonly<Props>) {
  const [opened, setOpened] = useState(false)

  function close() {
    if (!busy) setOpened(false)
  }

  function signOut() {
    setOpened(false)
    // By default, this would sign out every device.
    void auth.signOut({ scope: 'local' })
  }

  return (
    <>
      <Button variant="subtle" color="gray" c="dimmed" h={44} px={8} pos="absolute" top={0} left={8} onClick={() => setOpened(true)}>
        Account
      </Button>
      <Modal opened={opened} onClose={close} title="Account" withCloseButton={false} closeOnClickOutside={false}>
        <Stack>
          <Text style={{ overflowWrap: 'anywhere' }}>{user}</Text>
          <Group grow>
            <Button variant="default" size="lg" disabled={busy} onClick={close}>Close</Button>
            <Button size="lg" px="xs" onClick={signOut}>Sign out</Button>
          </Group>
          {/* In this order, a double tap on a button that disappears does not press another one. */}
          {children}
          {saving === 'sending' && <Text c="dimmed">Still saving. Signing out now would lose changes.</Text>}
          {(saving === 'failed' || saving === 'retrying') && (
            <>
              <Text c="var(--mantine-color-error)" role="alert">Some changes are not saved. Signing out would lose them.</Text>
              <Button variant="default" size="lg" loading={saving === 'retrying'} onClick={onSaveAgain}>Try again</Button>
            </>
          )}
        </Stack>
      </Modal>
    </>
  )
}

export default Account
