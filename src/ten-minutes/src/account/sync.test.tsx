import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'

// Dialogs open and close without animation.
vi.mock('../theme.ts', async (load) => {
  const module = await load<typeof import('../theme.ts')>()
  const components = { Modal: { defaultProps: { transitionProps: { duration: 0 } } } }
  return { ...module, theme: { ...module.theme, components } }
})

// jsdom has no ResizeObserver, which Mantine's SegmentedControl needs.
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }

// jsdom cannot scroll.
Element.prototype.scrollIntoView = () => {}

type Row = Record<string, unknown> & { id: string; position: number }

// The entries in the account, shared by all devices.
let rows: Row[] = []

function reply(url: URL, request: RequestInit) {
  if (url.pathname !== '/rest/v1/entries') return new Response(null, { status: 204 })
  if (new Headers(request.headers).get('Authorization') !== 'Bearer a.b.c') return new Response(null, { status: 401 })
  const id = url.searchParams.get('id')?.replace('eq.', '')
  const body = request.body ? JSON.parse(String(request.body)) : null
  if (request.method === 'POST') {
    for (const row of body) {
      if (!rows.some((known) => known.id === row.id)) rows.push({ ...row, position: rows.length + 1 })
    }
  } else if (request.method === 'PATCH') {
    rows = rows.map((row) => (row.id === id ? { ...row, ...body } : row))
  } else if (request.method === 'DELETE') {
    rows = rows.filter((row) => row.id !== id)
  } else {
    const before = Number(url.searchParams.get('position')?.replace('lt.', '') ?? Infinity)
    const found = rows.filter((row) => row.position < before).sort((a, b) => b.position - a.position)
    // Supabase returns at most 1,000 rows.
    return Response.json(found.slice(0, 1000), { headers: { 'Content-Range': `0-999/${found.length}` } })
  }
  return new Response(null, { status: 204 })
}

// Answers like Supabase, so the real client is tested without a network.
const server = vi.fn(async (url: string, request: RequestInit) => reply(new URL(url), request))

// Loading the app takes seconds on a busy computer, which would count for the first test.
beforeAll(() => import('../App.tsx'), 60_000)

beforeEach(() => {
  rows = []
  vi.stubEnv('VITE_SUPABASE_URL', 'https://project.example.com')
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'publishable-key')
  vi.stubGlobal('fetch', server)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  server.mockReset()
  server.mockImplementation(async (url, request) => reply(new URL(url), request))
  localStorage.clear()
})

// Loads the app as on a device that is signed in and has only these phrases and words of its own.
async function openDevice({ expiresIn = 3600, phrases = [], words = [] }: { expiresIn?: number; phrases?: object[]; words?: object[] } = {}) {
  cleanup()
  localStorage.clear()
  localStorage.setItem('ten-minutes.phrases', JSON.stringify(phrases))
  localStorage.setItem('ten-minutes.words', JSON.stringify(words))
  const user = { id: 'user-1', email: 'me@example.com', aud: 'authenticated' }
  const expiresAt = Math.round(Date.now() / 1000) + expiresIn
  localStorage.setItem('ten-minutes.session', JSON.stringify({ access_token: 'a.b.c', refresh_token: 'refresh', token_type: 'bearer', expires_in: 3600, expires_at: expiresAt, user }))
  await openApp()
}

async function openApp() {
  vi.resetModules()
  const { default: App } = await import('../App.tsx')
  render(<App />)
}

function press(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

async function add(kind: 'phrase' | 'word', fields: Record<string, string>) {
  fireEvent.click(await screen.findByRole('button', { name: `Add ${kind}` }))
  fill(`Add ${kind}`, fields)
}

function fill(dialogName: string, fields: Record<string, string>) {
  const dialog = within(screen.getByRole('dialog', { name: dialogName }))
  for (const [label, value] of Object.entries(fields)) fireEvent.change(dialog.getByLabelText(label), { target: { value } })
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))
}

async function listed() {
  return (await screen.findAllByRole('listitem')).map((item) => item.textContent)
}

test('shows added, imported, edited and deleted entries on another device', async () => {
  await openDevice()
  await add('phrase', { Phrase: 'old', Meaning: '1' })
  await add('phrase', { Phrase: 'wrong', Meaning: '2' })
  const file = new File(['first,3\nsecond,4'], 'phrases.csv')
  fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [file] } })
  await screen.findByText('Phrases added: 2. Already in the list: 0.')
  press(/^old/)
  fireEvent.click(within(screen.getByRole('dialog', { name: 'Phrase details' })).getByRole('button', { name: 'Edit' }))
  await screen.findByRole('dialog', { name: 'Edit phrase' })
  fill('Edit phrase', { Phrase: 'new' })
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit phrase' })).toBeNull())
  press('Close')
  press(/^wrong/)
  fireEvent.click(within(screen.getByRole('dialog', { name: 'Phrase details' })).getByRole('button', { name: 'Delete' }))
  fireEvent.click(within(await screen.findByRole('dialog', { name: 'Delete this phrase?' })).getByRole('button', { name: 'Delete' }))
  await waitFor(() => expect(rows.map((row) => row.text)).toEqual(['new', 'second', 'first']))

  await openDevice()
  expect(await listed()).toEqual(['first3', 'second4', 'new1'])
})

test('shows word details, and removes the ones that were cleared, on another device', async () => {
  await openDevice()
  fireEvent.click(await screen.findByRole('radio', { name: 'Vocabulary' }))
  await add('word', { Word: 'ice', Meaning: '-', 'Pronunciation (optional)': '/aɪs/', 'Part of speech (optional)': 'noun', 'Example (optional)': 'Cold ice.' })
  await waitFor(() => expect(rows).toHaveLength(1))

  await openDevice()
  fireEvent.click(await screen.findByRole('radio', { name: 'Vocabulary' }))
  fireEvent.click(await screen.findByRole('button', { name: /^ice/ }))
  const details = within(screen.getByRole('dialog', { name: 'Word details' }))
  for (const text of ['/aɪs/', 'noun', 'Cold ice.']) expect(details.getByText(text)).toBeTruthy()
  fireEvent.click(details.getByRole('button', { name: 'Edit' }))
  await screen.findByRole('dialog', { name: 'Edit word' })
  fill('Edit word', { 'Example (optional)': '' })
  await waitFor(() => expect(rows[0]).toMatchObject({ kind: 'word', pronunciation: '/aɪs/', part_of_speech: 'noun', example: null }))
})

test('keeps the due date on another device, without sending the unchanged text', async () => {
  rows = [{ id: '1', position: 1, kind: 'phrase', text: 'break the ice', meaning: '-', times_remembered: 1 }]
  await openDevice()
  await screen.findByRole('listitem')
  press('Study')
  press(/^break the ice/)
  press('Remembered')
  const nextDue = screen.getByText(/^Next due/).textContent
  await waitFor(() => expect(rows[0].times_remembered).toBe(2))
  expect(JSON.parse(String(server.mock.lastCall?.[1].body))).toEqual({ times_remembered: 2, due_date: rows[0].due_date })

  await openDevice()
  await screen.findByRole('listitem')
  press('Study')
  expect(screen.getByText(/^Next due/).textContent).toBe(nextDue)
})

test('says that changes are not saved, and sends each of them once when trying again', async () => {
  await openDevice()
  await screen.findByText('No phrases yet.')
  // The first change arrives, but its reply is lost.
  server.mockImplementationOnce(async (url, request) => {
    reply(new URL(url), request)
    throw new TypeError('Failed to fetch')
  })
  await add('phrase', { Phrase: 'one', Meaning: '1' })
  expect((await screen.findByRole('alert')).textContent).toContain('Not saved')
  server.mockRejectedValueOnce(new TypeError('Failed to fetch'))
  await add('phrase', { Phrase: 'two', Meaning: '2' })
  await waitFor(() => expect(server).toHaveBeenCalledTimes(3))
  expect(screen.getByRole('alert').textContent).toContain('Not saved')

  await waitFor(() => press('Try again'))
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  expect(rows.map((row) => row.text)).toEqual(['one', 'two'])
})

test('shows an error instead of lists that cannot be loaded', async () => {
  rows = [{ id: '1', position: 1, kind: 'phrase', text: 'break the ice', meaning: '-' }]
  server.mockResolvedValueOnce(Response.json({ message: 'broken' }, { status: 500 }))
  await openDevice()
  expect((await screen.findByRole('alert')).textContent).toContain('Could not load')
  expect(screen.queryByRole('button', { name: 'Add phrase' })).toBeNull()

  press('Try again')
  expect(await listed()).toEqual(['break the ice-'])
})

test('shows changes from another device when going back to the app, and keeps its own', async () => {
  rows = [{ id: '1', position: 1, kind: 'phrase', text: 'old', meaning: '-' }]
  await openDevice()
  expect(await listed()).toEqual(['old-'])
  rows[0].text = 'new'
  fireEvent(document, new Event('visibilitychange'))
  await screen.findByText('new')

  // A phrase added while the lists are loading again is not in the reply.
  let answer!: (response: Response) => void
  server.mockReturnValueOnce(new Promise((resolve) => { answer = resolve }))
  fireEvent(document, new Event('visibilitychange'))
  await waitFor(() => expect(server).toHaveBeenCalledTimes(3))
  await add('phrase', { Phrase: 'added', Meaning: '-' })
  await waitFor(() => expect(rows).toHaveLength(2))
  await act(async () => answer(Response.json([rows[0]])))
  expect(await listed()).toEqual(['added-', 'new-'])
})

test('warns before signing out while a change is not saved yet', async () => {
  await openDevice()
  await screen.findByText('No phrases yet.')
  let answer!: (response: Response) => void
  server.mockReturnValueOnce(new Promise((resolve) => { answer = resolve }))
  await add('phrase', { Phrase: 'one', Meaning: '1' })
  press('Account')
  expect(screen.getByText(/^Still saving/)).toBeTruthy()

  answer(new Response(null, { status: 201 }))
  await waitFor(() => expect(screen.queryByText(/^Still saving/)).toBeNull())
})

test('says that a change is not saved when the server never answers', async () => {
  await openDevice()
  await screen.findByText('No phrases yet.')
  vi.useFakeTimers()
  server.mockImplementationOnce((_url, request) => new Promise((_resolve, reject) => {
    request.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
  }))
  fireEvent.click(screen.getByRole('button', { name: 'Add phrase' }))
  fill('Add phrase', { Phrase: 'one', Meaning: '1' })
  await act(() => vi.advanceTimersByTimeAsync(20_000))
  expect(screen.getByRole('alert').textContent).toContain('Not saved')
})

test('loads more entries than Supabase returns at once', async () => {
  rows = Array.from({ length: 2500 }, (_, i) => ({ id: `${i}`, position: i + 1, kind: 'phrase', text: `phrase ${i + 1}`, meaning: '-' }))
  await openDevice()
  expect((await listed())[0]).toBe('phrase 2500-')
  fireEvent.click(screen.getByRole('button', { name: '250' }))
  expect(await listed()).toEqual(Array.from({ length: 10 }, (_, i) => `phrase ${10 - i}-`))
})

test('keeps the phrases in this browser apart from the account', async () => {
  rows = [{ id: '1', position: 1, kind: 'phrase', text: 'in my account', meaning: '-' }]
  await openDevice()
  await screen.findByRole('listitem')
  cleanup()
  const phrases = JSON.stringify([{ id: '2', text: 'in this browser', meaning: '-' }])
  const words = JSON.stringify([{ id: '3', text: 'word', meaning: '-' }])
  localStorage.setItem('ten-minutes.phrases', phrases)
  localStorage.setItem('ten-minutes.words', words)
  await openApp()
  expect(await listed()).toEqual(['in my account-'])
  await add('phrase', { Phrase: 'new', Meaning: '-' })
  expect(await listed()).toEqual(['new-', 'in my account-'])
  await waitFor(() => expect(rows).toHaveLength(2))

  press('Account')
  press('Sign out')
  await screen.findByRole('form', { name: 'Sign in' })
  expect(screen.queryByRole('listitem')).toBeNull()
  expect(localStorage.getItem('ten-minutes.phrases')).toBe(phrases)
  expect(localStorage.getItem('ten-minutes.words')).toBe(words)
})

test('does not fall back to this browser when the session cannot be renewed', async () => {
  vi.useFakeTimers()
  server.mockRejectedValue(new TypeError('Failed to fetch'))
  await openDevice({ expiresIn: -60 })
  // The client keeps trying to renew it for a while.
  await act(() => vi.advanceTimersByTimeAsync(60_000))
  expect(screen.getByRole('alert').textContent).toContain('Could not load')
  expect(screen.getByRole('button', { name: 'Account' })).toBeTruthy()
})

async function openAccount() {
  fireEvent.click(await screen.findByRole('button', { name: 'Account' }))
  return within(screen.getByRole('dialog', { name: 'Account' }))
}

test('copies the phrases and words of this browser to the account, with details and progress', async () => {
  const phrases = [
    { id: '1', text: 'newest', meaning: '-', timesRemembered: 2, dueDate: '2999-03-09' },
    { id: '2', text: 'ICE', meaning: 'in this browser', timesRemembered: 1, dueDate: '2999-01-01' },
    { id: '3', text: 'oldest', meaning: '-' },
  ]
  const words = [{ id: '4', text: 'ice', meaning: '-', pronunciation: '/aɪs/', partOfSpeech: 'noun', example: 'Cold ice.' }]
  rows = [{ id: '5', position: 1, kind: 'phrase', text: 'Ice', meaning: 'in my account', times_remembered: 4, due_date: '2999-12-31' }]
  await openDevice({ phrases, words })
  await screen.findByRole('listitem')
  const dialog = await openAccount()
  expect(dialog.getByText('This browser has 3 phrases and 1 word. 3 are not in your account yet.')).toBeTruthy()
  expect(rows).toHaveLength(1)

  fireEvent.click(dialog.getByRole('button', { name: 'Copy to my account' }))
  expect(await dialog.findByText('This browser has 3 phrases and 1 word. All are in your account.')).toBeTruthy()
  expect(dialog.queryByRole('button', { name: 'Copy to my account' })).toBeNull()
  expect(JSON.parse(localStorage.getItem('ten-minutes.phrases')!)).toEqual(phrases)
  expect(JSON.parse(localStorage.getItem('ten-minutes.words')!)).toEqual(words)

  await openDevice()
  expect(await listed()).toEqual(['newest-', 'oldest-', 'Icein my account'])
  expect(rows.map((row) => [row.kind, row.text, row.times_remembered, row.due_date])).toEqual([
    ['phrase', 'Ice', 4, '2999-12-31'],
    ['phrase', 'oldest', null, null],
    ['phrase', 'newest', 2, '2999-03-09'],
    ['word', 'ice', null, null],
  ])
  expect(rows[3]).toMatchObject({ pronunciation: '/aɪs/', part_of_speech: 'noun', example: 'Cold ice.' })
  // With the ids of this browser, copies made by another user would be ignored.
  for (const { id } of [...phrases, ...words]) expect(rows.some((row) => row.id === id)).toBe(false)
  expect((await openAccount()).queryByText(/^This browser has/)).toBeNull()
})

test('copies each entry once when the first try fails', async () => {
  await openDevice({ phrases: [{ id: '1', text: 'one', meaning: '-' }], words: [{ id: '2', text: 'two', meaning: '-' }] })
  await screen.findByText('No phrases yet.')
  const dialog = await openAccount()
  // The account is read, then the phrase arrives, but its reply is lost.
  server.mockImplementationOnce(async (url, request) => reply(new URL(url), request))
  server.mockImplementationOnce(async (url, request) => {
    reply(new URL(url), request)
    throw new TypeError('Failed to fetch')
  })
  fireEvent.click(dialog.getByRole('button', { name: 'Copy to my account' }))
  expect((await dialog.findByRole('alert')).textContent).toContain('not saved')
  expect(dialog.queryByText(/All are in your account/)).toBeNull()

  fireEvent.click(dialog.getByRole('button', { name: 'Try again' }))
  expect(await dialog.findByText(/All are in your account/)).toBeTruthy()
  expect(dialog.queryByRole('alert')).toBeNull()
  expect(rows.map((row) => row.text)).toEqual(['one', 'two'])
})

test('copies what the browser has now, without what another device copied in the meantime', async () => {
  await openDevice({ phrases: [{ id: '1', text: 'one', meaning: '-' }, { id: '2', text: 'two', meaning: '-' }] })
  await screen.findByText('No phrases yet.')
  const dialog = await openAccount()
  rows = [{ id: '3', position: 1, kind: 'phrase', text: 'one', meaning: 'from my phone' }]
  // Studied in another tab.
  localStorage.setItem('ten-minutes.phrases', JSON.stringify([{ id: '2', text: 'two', meaning: '-', timesRemembered: 1, dueDate: '2999-01-01' }, { id: '1', text: 'one', meaning: '-' }]))

  fireEvent.click(dialog.getByRole('button', { name: 'Copy to my account' }))
  expect(await dialog.findByText(/All are in your account/)).toBeTruthy()
  expect(rows.map((row) => [row.text, row.times_remembered])).toEqual([['one', undefined], ['two', 1]])
  fireEvent.click(dialog.getByRole('button', { name: 'Close' }))
  expect(await listed()).toEqual(['two-', 'onefrom my phone'])
})

test('copies nothing when the account cannot be read, and can try again', async () => {
  await openDevice({ phrases: [{ id: '1', text: 'one', meaning: '-' }] })
  await screen.findByText('No phrases yet.')
  const dialog = await openAccount()
  server.mockRejectedValueOnce(new TypeError('Failed to fetch'))
  fireEvent.click(dialog.getByRole('button', { name: 'Copy to my account' }))
  expect((await dialog.findByRole('alert')).textContent).toContain('Could not copy')
  expect(rows).toEqual([])

  fireEvent.click(dialog.getByRole('button', { name: 'Copy to my account' }))
  expect(await dialog.findByText(/All are in your account/)).toBeTruthy()
  expect(dialog.queryByRole('alert')).toBeNull()
  expect(rows).toHaveLength(1)
})

test('keeps the copy button away from the place of Try again', async () => {
  await openDevice({ phrases: [{ id: '1', text: 'one', meaning: '-' }] })
  await screen.findByText('No phrases yet.')
  server.mockRejectedValueOnce(new TypeError('Failed to fetch'))
  await add('phrase', { Phrase: 'two', Meaning: '-' })
  await screen.findByRole('alert')
  const dialog = await openAccount()
  const copy = dialog.getByRole<HTMLButtonElement>('button', { name: 'Copy to my account' })
  const tryAgain = dialog.getByRole('button', { name: 'Try again' })
  expect(copy.disabled).toBe(true)
  expect(copy.compareDocumentPosition(tryAgain)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
})

test('notices phrases that another tab adds to this browser', async () => {
  await openDevice()
  await screen.findByText('No phrases yet.')
  const dialog = await openAccount()
  expect(dialog.queryByText(/^This browser has/)).toBeNull()
  localStorage.setItem('ten-minutes.phrases', JSON.stringify([{ id: '1', text: 'one', meaning: '-' }]))
  fireEvent(window, new StorageEvent('storage', { key: 'ten-minutes.phrases' }))
  expect(dialog.getByText('This browser has 1 phrase and 0 words. 1 is not in your account yet.')).toBeTruthy()
})

test('cannot be closed while the account is read for copying, so an error is always seen', async () => {
  await openDevice({ phrases: [{ id: '1', text: 'one', meaning: '-' }] })
  await screen.findByText('No phrases yet.')
  const dialog = await openAccount()
  let fail!: (error: Error) => void
  server.mockReturnValueOnce(new Promise((_resolve, reject) => { fail = reject }))
  fireEvent.click(dialog.getByRole('button', { name: 'Copy to my account' }))
  const close = dialog.getByRole<HTMLButtonElement>('button', { name: 'Close' })
  expect(close.disabled).toBe(true)
  fireEvent.keyDown(close, { key: 'Escape' })
  expect(screen.getByRole('dialog', { name: 'Account' })).toBeTruthy()

  await waitFor(() => expect(server).toHaveBeenCalledTimes(2))
  fail(new TypeError('Failed to fetch'))
  expect((await dialog.findByRole('alert')).textContent).toContain('Could not copy')
  expect(close.disabled).toBe(false)
})
