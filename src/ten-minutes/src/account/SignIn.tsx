import { Button, PasswordInput, Stack, TextInput } from '@mantine/core'
import { useState, type SubmitEvent } from 'react'
import type { Auth } from './supabase.ts'

type Props = {
  auth: Auth
}

// Returns what went wrong, or an empty text when signed in.
async function trySignIn(auth: Auth, email: string, password: string) {
  try {
    const { error } = await auth.signInWithPassword({ email, password })
    if (!error) return ''
    if (error.code === 'invalid_credentials') return 'Wrong email or password.'
    return 'Could not sign in. Check your connection, or try again later.'
  } catch {
    return 'Could not sign in. The browser refused to store the session.'
  }
}

function SignIn({ auth }: Readonly<Props>) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [signingIn, setSigningIn] = useState(false)

  async function signIn(event: SubmitEvent) {
    event.preventDefault()
    setError('')
    setSigningIn(true)
    setError(await trySignIn(auth, email, password))
    setSigningIn(false)
  }

  return (
    <form aria-label="Sign in" onSubmit={signIn}>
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
        <Button type="submit" size="lg" loading={signingIn}>Sign in</Button>
      </Stack>
    </form>
  )
}

export default SignIn
