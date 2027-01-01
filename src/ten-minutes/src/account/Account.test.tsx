import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'

// Dialogs open and close without animation.
vi.mock('../theme.ts', async (load) => {
  const module = await load<typeof import('../theme.ts')>()
  const components = { Modal: { defaultProps: { transitionProps: { duration: 0 } } } }
  return { ...module, theme: { ...module.theme, components } }
})

// jsdom has no ResizeObserver, which Mantine's SegmentedControl needs.
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }

const EMAIL = 'me@example.com'

// Answers like Supabase Auth, so the real client is tested without a network.
const server = vi.fn(async (url: string, request: RequestInit) => {
  if (url.includes('/logout')) return new Response(null, { status: 204 })
  if (url.includes('/entries')) return Response.json([])
  const { email, password } = JSON.parse(String(request.body))
  if (email !== EMAIL || password !== 'correct') {
    return Response.json({ error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, { status: 400 })
  }
  const user = { id: 'user-1', email, aud: 'authenticated' }
  return Response.json({ access_token: 'a.b.c', refresh_token: 'refresh', token_type: 'bearer', expires_in: 3600, user })
})

// Loading the app takes seconds on a busy computer, which would count for the first test.
beforeAll(() => import('../App.tsx'), 30_000)

beforeEach(() => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://project.example.com')
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'publishable-key')
  vi.stubGlobal('fetch', server)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  server.mockClear()
  localStorage.clear()
})

// Loads the app with a new Supabase client, as when the app is reopened.
async function openApp() {
  cleanup()
  vi.resetModules()
  const { default: App } = await import('../App.tsx')
  render(<App />)
}

async function signIn(password: string) {
  fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Sign in' }))
  fireEvent.change(dialog.getByLabelText('Email'), { target: { value: EMAIL } })
  fireEvent.change(dialog.getByLabelText('Password'), { target: { value: password } })
  fireEvent.click(dialog.getByRole('button', { name: 'Sign in' }))
  return dialog
}

async function openAccount() {
  fireEvent.click(await screen.findByRole('button', { name: 'Account' }))
  return within(screen.getByRole('dialog', { name: 'Account' }))
}

test('shows who is signed in, also after the app is reopened', async () => {
  await openApp()
  await signIn('correct')
  expect((await openAccount()).getByText(EMAIL)).toBeTruthy()

  await openApp()
  expect((await openAccount()).getByText(EMAIL)).toBeTruthy()
})

test('shows an error and stays signed out when the password is wrong', async () => {
  await openApp()
  const dialog = await signIn('wrong')
  expect((await dialog.findByRole('alert')).textContent).toBe('Wrong email or password.')

  await openApp()
  expect(await screen.findByRole('button', { name: 'Sign in' })).toBeTruthy()
})

test('does not blame the password when the connection fails', async () => {
  await openApp()
  server.mockRejectedValueOnce(new TypeError('Failed to fetch'))
  const dialog = await signIn('correct')
  expect((await dialog.findByRole('alert')).textContent).toContain('Check your connection')
})

test('shows an error when the browser cannot store the session', async () => {
  await openApp()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full') })
  const dialog = await signIn('correct')
  expect((await dialog.findByRole('alert')).textContent).toContain('The browser refused')
  expect(dialog.getByRole<HTMLButtonElement>('button', { name: 'Sign in' }).disabled).toBe(false)
})

test('cannot be cancelled while signing in, so the result is always shown', async () => {
  await openApp()
  let reply!: (response: Response) => void
  server.mockReturnValueOnce(new Promise((resolve) => { reply = resolve }))
  const dialog = await signIn('correct')
  expect(dialog.getByRole<HTMLButtonElement>('button', { name: 'Cancel' }).disabled).toBe(true)
  fireEvent.keyDown(dialog.getByLabelText('Password'), { key: 'Escape' })
  expect(screen.getByRole('dialog', { name: 'Sign in' })).toBeTruthy()

  reply(Response.json({}, { status: 500 }))
  expect((await dialog.findByRole('alert')).textContent).toContain('Could not sign in')
  expect(dialog.getByRole<HTMLButtonElement>('button', { name: 'Cancel' }).disabled).toBe(false)
})

test('signs out on this device only, also after the app is reopened', async () => {
  await openApp()
  await signIn('correct')
  fireEvent.click((await openAccount()).getByRole('button', { name: 'Sign out' }))
  expect(await screen.findByRole('button', { name: 'Sign in' })).toBeTruthy()
  await waitFor(() => expect(server.mock.lastCall?.[0]).toContain('/logout?scope=local'))

  await openApp()
  expect(await screen.findByRole('button', { name: 'Sign in' })).toBeTruthy()
})

test('leaves the phrases and words in this browser unchanged when signing in and out', async () => {
  const phrases = JSON.stringify([{ id: '1', text: 'break the ice', meaning: '-', timesRemembered: 1, dueDate: '2026-03-09' }])
  const words = JSON.stringify([{ id: '2', text: 'ice', meaning: '-' }])
  localStorage.setItem('ten-minutes.phrases', phrases)
  localStorage.setItem('ten-minutes.words', words)
  await openApp()
  await signIn('correct')
  fireEvent.click((await openAccount()).getByRole('button', { name: 'Sign out' }))
  await screen.findByRole('button', { name: 'Sign in' })
  expect(screen.getByText('break the ice')).toBeTruthy()
  expect(localStorage.getItem('ten-minutes.phrases')).toBe(phrases)
  expect(localStorage.getItem('ten-minutes.words')).toBe(words)
})

test('shows no account button when the app is not connected to Supabase', async () => {
  vi.stubEnv('VITE_SUPABASE_URL', '')
  await openApp()
  expect(screen.queryByRole('button', { name: 'Sign in' })).toBeNull()
})
