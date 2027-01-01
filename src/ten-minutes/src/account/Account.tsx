import { Button, Group, Modal, PasswordInput, Stack, Text, TextInput } from '@mantine/core'
import { useState, type ReactNode, type SubmitEvent } from 'react'
import { supabase } from './supabase.ts'
import type { Saving } from './useLists.ts'

type Props = {
  auth: NonNullable<typeof supabase>['auth']
  // The email, null when signed out, or undefined while not known yet.
  user: string | null | undefined
  saving: Saving
  onSaveAgain: () => void
  // Whether something in the children must finish before the dialog can be closed.
  busy: boolean
  // Shown below the buttons when signed in.
  children?: ReactNode
}

// Returns what went wrong, or an empty text when signed in.
async function trySignIn(auth: Props['auth'], email: string, password: string) {
  try {
    const { error } = await auth.signInWithPassword({ email, password })
    if (!error) return ''
    if (error.code === 'invalid_credentials') return 'Wrong email or password.'
    return 'Could not sign in. Check your connection, or try again later.'
  } catch {
    return 'Could not sign in. The browser refused to store the session.'
  }
}

function AccountDialog({ auth, user, saving, onSaveAgain, busy, children }: Readonly<Props>) {
  const [opened, setOpened] = useState(false)
  // Set when the dialog opens, so that its content does not change while it closes.
  const [title, setTitle] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [signingIn, setSigningIn] = useState(false)

  if (user === undefined) return null
  const buttonText = user === null ? 'Sign in' : 'Account'

  function open() {
    setTitle(buttonText)
    setPassword('')
    setError('')
    setOpened(true)
  }

  function close() {
    // Closing would not stop the request, so wait for its result.
    if (!signingIn && !busy) setOpened(false)
  }

  async function signIn(event: SubmitEvent) {
    event.preventDefault()
    setError('')
    setSigningIn(true)
    const failure = await trySignIn(auth, email, password)
    setSigningIn(false)
    setError(failure)
    if (failure) return
    setPassword('')
    setOpened(false)
  }

  function signOut() {
    setOpened(false)
    // By default, this would sign out every device.
    void auth.signOut({ scope: 'local' })
  }

  return (
    <>
      <Button variant="subtle" color="gray" c="dimmed" h={44} px={8} pos="absolute" top={0} left={8} onClick={open}>
        {buttonText}
      </Button>
      <Modal opened={opened} onClose={close} title={title} withCloseButton={false} closeOnClickOutside={false}>
        {title === 'Account' ? (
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
        ) : (
          <form onSubmit={signIn}>
            <Stack>
              <TextInput
                label="Email"
                type="email"
                size="lg"
                autoComplete="username"
                required withAsterisk={false}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <PasswordInput
                label="Password"
                size="lg"
                autoComplete="current-password"
                required withAsterisk={false}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                error={error}
                errorProps={{ role: 'alert' }}
              />
              <Group grow>
                <Button variant="default" size="lg" disabled={signingIn} onClick={close}>Cancel</Button>
                <Button type="submit" size="lg" loading={signingIn}>Sign in</Button>
              </Group>
            </Stack>
          </form>
        )}
      </Modal>
    </>
  )
}

function Account(props: Readonly<Omit<Props, 'auth'>>) {
  return supabase && <AccountDialog auth={supabase.auth} {...props} />
}

export default Account
