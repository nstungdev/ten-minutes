import { Button, Group, Modal, PasswordInput, Stack, Text, TextInput } from '@mantine/core'
import { useEffect, useState, type SubmitEvent } from 'react'
import { supabase } from './supabase.ts'

type Props = {
  auth: NonNullable<typeof supabase>['auth']
}

function AccountDialog({ auth }: Readonly<Props>) {
  // Undefined until the stored session is read, and null when signed out.
  const [user, setUser] = useState<string | null>()
  const [opened, setOpened] = useState(false)
  // Set when the dialog opens, so that its content does not change while it closes.
  const [title, setTitle] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [signingIn, setSigningIn] = useState(false)

  useEffect(() => {
    const { data } = auth.onAuthStateChange((_event, session) => setUser(session ? session.user.email ?? '' : null))
    return () => data.subscription.unsubscribe()
  }, [auth])

  if (user === undefined) return null
  const buttonText = user === null ? 'Sign in' : 'Account'

  function open() {
    setTitle(buttonText)
    setPassword('')
    setError('')
    setOpened(true)
  }

  async function signIn(event: SubmitEvent) {
    event.preventDefault()
    setError('')
    setSigningIn(true)
    const { error: failure } = await auth.signInWithPassword({ email, password })
    setSigningIn(false)
    if (!failure) {
      setPassword('')
      setOpened(false)
    } else if (failure.code === 'invalid_credentials') {
      setError('Wrong email or password.')
    } else {
      setError('Could not sign in. Check your connection, or try again later.')
    }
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
      <Modal opened={opened} onClose={() => setOpened(false)} title={title} withCloseButton={false} closeOnClickOutside={false}>
        {title === 'Account' ? (
          <Stack>
            <Text style={{ overflowWrap: 'anywhere' }}>{user}</Text>
            <Group grow>
              <Button variant="default" size="lg" onClick={() => setOpened(false)}>Close</Button>
              <Button size="lg" px="xs" onClick={signOut}>Sign out</Button>
            </Group>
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
                <Button variant="default" size="lg" onClick={() => setOpened(false)}>Cancel</Button>
                <Button type="submit" size="lg" loading={signingIn}>Sign in</Button>
              </Group>
            </Stack>
          </form>
        )}
      </Modal>
    </>
  )
}

function Account() {
  return supabase && <AccountDialog auth={supabase.auth} />
}

export default Account
