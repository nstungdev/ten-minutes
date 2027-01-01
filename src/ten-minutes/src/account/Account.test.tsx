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
  if (url.includes('/entries')) {
    const rows = [{ id: '1', position: 1, kind: 'phrase', text: 'in my account', meaning: '-' }]
    return Response.json(rows, { headers: { 'Content-Range': '0-0/1' } })
  }
  const { email, password } = JSON.parse(String(request.body))
  if (email !== EMAIL || password !== 'correct') {
    return Response.json({ error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, { status: 400 })
  }
  const user = { id: 'user-1', email, aud: 'authenticated' }
  return Response.json({ access_token: 'a.b.c', refresh_token: 'refresh', token_type: 'bearer', expires_in: 3600, user })
})

// Loading the app takes seconds on a busy computer, which would count for the first test.
beforeAll(() => import('../App.tsx'), 60_000)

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

function signInForm() {
  return screen.findByRole('form', { name: 'Sign in' })
}

async function signIn(password: string) {
  const form = within(await signInForm())
  fireEvent.change(form.getByLabelText('Email'), { target: { value: EMAIL } })
  fireEvent.change(form.getByLabelText('Password'), { target: { value: password } })
  fireEvent.click(form.getByRole('button', { name: 'Sign in' }))
  return form
}

async function openAccount() {
  fireEvent.click(await screen.findByRole('button', { name: 'Account' }))
  return within(screen.getByRole('dialog', { name: 'Account' }))
}

test('shows only the sign-in form when signed out, and then the phrases in the account', async () => {
  localStorage.setItem('ten-minutes.phrases', JSON.stringify([{ id: '1', text: 'in this browser', meaning: '-' }]))
  await openApp()
  await signInForm()
  expect(screen.queryByText('in this browser')).toBeNull()
  expect(screen.queryByRole('radiogroup')).toBeNull()
  expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['', 'Sign in'])

  await signIn('correct')
  expect(await screen.findByText('in my account')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Study' })).toBeTruthy()
  expect(screen.queryByRole('form')).toBeNull()
})

test('never shows the sign-in form when the app is reopened while signed in', async () => {
  await openApp()
  await signIn('correct')
  await screen.findByText('in my account')
  cleanup()

  const form = vi.fn()
  const observer = new MutationObserver(() => { if (screen.queryByRole('form')) form() })
  observer.observe(document.body, { childList: true, subtree: true })
  await openApp()
  await screen.findByText('in my account')
  observer.disconnect()
  expect(form).not.toHaveBeenCalled()
})

test('shows who is signed in, also after the app is reopened', async () => {
  await openApp()
  await signIn('correct')
  expect((await openAccount()).getByText(EMAIL)).toBeTruthy()

  await openApp()
  expect((await openAccount()).getByText(EMAIL)).toBeTruthy()
})

test('shows an error and stays signed out when the password is wrong', async () => {
  await openApp()
  const form = await signIn('wrong')
  expect((await form.findByRole('alert')).textContent).toBe('Wrong email or password.')

  await openApp()
  expect(await signInForm()).toBeTruthy()
})

test('does not blame the password when the connection fails', async () => {
  await openApp()
  server.mockRejectedValueOnce(new TypeError('Failed to fetch'))
  const form = await signIn('correct')
  expect((await form.findByRole('alert')).textContent).toContain('Check your connection')
})

test('shows an error when the browser cannot store the session', async () => {
  await openApp()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full') })
  const form = await signIn('correct')
  expect((await form.findByRole('alert')).textContent).toContain('The browser refused')
  expect(form.getByRole<HTMLButtonElement>('button', { name: 'Sign in' }).disabled).toBe(false)
})

test('signs out on this device only, also after the app is reopened', async () => {
  await openApp()
  await signIn('correct')
  fireEvent.click((await openAccount()).getByRole('button', { name: 'Sign out' }))
  expect(await signInForm()).toBeTruthy()
  await waitFor(() => expect(server.mock.lastCall?.[0]).toContain('/logout?scope=local'))

  await openApp()
  expect(await signInForm()).toBeTruthy()
})

test('opens fresh after signing out and in again', async () => {
  await openApp()
  await signIn('correct')
  await screen.findByText('in my account')
  fireEvent.change(screen.getByRole('textbox', { name: 'Search phrases' }), { target: { value: 'something else' } })
  expect(screen.queryByText('in my account')).toBeNull()
  fireEvent.click((await openAccount()).getByRole('button', { name: 'Sign out' }))

  await signIn('correct')
  expect(await screen.findByText('in my account')).toBeTruthy()
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Search phrases' }).value).toBe('')
})

test('leaves the phrases and words in this browser unchanged when signing in and out', async () => {
  const phrases = JSON.stringify([{ id: '1', text: 'break the ice', meaning: '-', timesRemembered: 1, dueDate: '2026-03-09' }])
  const words = JSON.stringify([{ id: '2', text: 'ice', meaning: '-' }])
  localStorage.setItem('ten-minutes.phrases', phrases)
  localStorage.setItem('ten-minutes.words', words)
  await openApp()
  await signIn('correct')
  fireEvent.click((await openAccount()).getByRole('button', { name: 'Sign out' }))
  await signInForm()
  expect(localStorage.getItem('ten-minutes.phrases')).toBe(phrases)
  expect(localStorage.getItem('ten-minutes.words')).toBe(words)
})

test('works without an account when the app is not connected to Supabase', async () => {
  vi.stubEnv('VITE_SUPABASE_URL', '')
  await openApp()
  expect(screen.getByRole('button', { name: 'Study' })).toBeTruthy()
  expect(screen.queryByRole('form')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Account' })).toBeNull()
})
