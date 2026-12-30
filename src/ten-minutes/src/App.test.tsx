import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.tsx'

// Dialogs open without animation, so savePhrase does not have to wait.
vi.mock('./theme.ts', async (load) => {
  const module = await load<typeof import('./theme.ts')>()
  const components = { Modal: { defaultProps: { transitionProps: { duration: 0 } } } }
  return { ...module, theme: { ...module.theme, components } }
})

// jsdom has no ResizeObserver, which Mantine's SegmentedControl needs.
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
})

function openAddDialog() {
  fireEvent.click(screen.getByRole('button', { name: 'Add phrase' }))
  return within(screen.getByRole('dialog', { name: 'Add phrase' }))
}

function savePhrase(phrase: string, meaning: string) {
  const dialog = openAddDialog()
  typeInDialog(dialog, phrase, meaning)
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))
}

// Stores "phrase 1" (newest) up to "phrase <count>".
function storePhrases(count: number) {
  const phrases = Array.from({ length: count }, (_, i) => ({ id: `${i + 1}`, text: `phrase ${i + 1}`, meaning: '-' }))
  localStorage.setItem('ten-minutes.phrases', JSON.stringify(phrases))
}

// jsdom cannot scroll, so a stand-in records what would be scrolled to.
function openPage(page: number) {
  const scrollIntoView = vi.fn<(this: Element) => void>()
  Element.prototype.scrollIntoView = scrollIntoView
  fireEvent.click(screen.getByRole('button', { name: `${page}` }))
  return scrollIntoView
}

function searchBox() {
  return screen.getByRole<HTMLInputElement>('textbox', { name: 'Search phrases' })
}

function currentPage() {
  return within(screen.getByRole('navigation', { name: 'Pages' })).getByRole('button', { current: 'page' }).textContent
}

function listedPhrases() {
  return screen.queryAllByRole('listitem').map((item) => item.textContent)
}

function openDetails(phrase: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${phrase}`) }))
  return within(screen.getByRole('dialog', { name: 'Phrase details' }))
}

async function openDeleteDialog(phrase: string) {
  fireEvent.click(openDetails(phrase).getByRole('button', { name: 'Delete' }))
  return within(await screen.findByRole('dialog', { name: 'Delete this phrase?' }))
}

async function openEditDialog(phrase: string) {
  fireEvent.click(openDetails(phrase).getByRole('button', { name: 'Edit' }))
  return within(await screen.findByRole('dialog', { name: 'Edit phrase' }))
}

type Dialog = ReturnType<typeof openAddDialog>

function typeInDialog(dialog: Dialog, phrase: string, meaning: string) {
  fireEvent.change(dialog.getByLabelText('Phrase'), { target: { value: phrase } })
  fireEvent.change(dialog.getByLabelText('Meaning'), { target: { value: meaning } })
}

function typedInDialog(dialog: Dialog) {
  return ['Phrase', 'Meaning'].map((label) => dialog.getByLabelText<HTMLInputElement>(label).value)
}

function importCsv(container: HTMLElement, csv: string) {
  const file = new File([csv], 'phrases.csv', { type: 'text/csv' })
  fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } })
}

test('shows the app name and an empty phrase list message', () => {
  render(<App />)

  expect(screen.getByRole('heading', { name: 'ten-minutes' })).toBeDefined()
  expect(screen.getByText('No phrases yet.')).toBeDefined()
})

test('shows buttons to add and import, and no form', () => {
  render(<App />)

  expect(screen.getByRole('button', { name: 'Add phrase' })).toBeDefined()
  expect(screen.getByRole('button', { name: 'Import CSV' })).toBeDefined()
  expect(screen.queryAllByRole('textbox')).toEqual([])
})

test('shows no demo links or images', () => {
  const { container } = render(<App />)

  expect(container.querySelectorAll('a, img, svg')).toHaveLength(0)
})

test('lists saved phrases, newest first, and opens the next dialog empty', () => {
  render(<App />)

  savePhrase('  break the ice ', ' bắt chuyện ')
  expect(screen.queryByRole('dialog')).toBeNull()
  savePhrase('call it a day', 'nghỉ tay')

  expect(screen.queryByRole('dialog')).toBeNull()
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay', 'break the icebắt chuyện'])
  expect(screen.queryByText('No phrases yet.')).toBeNull()
  expect(typedInDialog(openAddDialog())).toEqual(['', ''])
})

test('adds nothing when the dialog is cancelled', () => {
  render(<App />)

  const dialog = openAddDialog()
  typeInDialog(dialog, 'call it a day', 'nghỉ tay')
  fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }))

  expect(screen.queryByRole('dialog')).toBeNull()
  expect(listedPhrases()).toEqual([])
  expect(localStorage).toHaveLength(0)
  expect(typedInDialog(openAddDialog())).toEqual(['', ''])
})

test.each([
  { phrase: '', meaning: 'nghỉ tay', messages: ['Enter a phrase.'] },
  { phrase: 'call it a day', meaning: '', messages: ['Enter a meaning.'] },
  { phrase: '  ', meaning: '  ', messages: ['Enter a phrase.', 'Enter a meaning.'] },
])('does not save "$phrase" with meaning "$meaning"', ({ phrase, meaning, messages }) => {
  render(<App />)

  savePhrase(phrase, meaning)

  expect(typedInDialog(within(screen.getByRole('dialog')))).toEqual([phrase, meaning])
  expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual(messages)
  expect(listedPhrases()).toEqual([])
  expect(localStorage).toHaveLength(0)
})

test('keeps phrases after the app is reopened', () => {
  const { unmount } = render(<App />)
  savePhrase('call it a day', 'nghỉ tay')
  unmount()

  render(<App />)

  expect(listedPhrases()).toEqual(['call it a daynghỉ tay'])
})

test('keeps the typed text when the browser cannot store it', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError')
  })
  render(<App />)

  savePhrase('call it a day', 'nghỉ tay')

  expect(screen.getByRole('alert').textContent).toBe('Could not save. The browser refused to store the phrase.')
  expect(screen.getByLabelText<HTMLInputElement>('Phrase').value).toBe('call it a day')
  expect(screen.getByLabelText<HTMLInputElement>('Meaning').value).toBe('nghỉ tay')
  expect(listedPhrases()).toEqual([])

  savePhrase('', 'nghỉ tay')

  expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual(['Enter a phrase.'])
})

test('keeps phrases saved in another tab', () => {
  render(<App />)
  const otherTab = [{ id: '1', text: 'break the ice', meaning: 'bắt chuyện' }]
  localStorage.setItem('ten-minutes.phrases', JSON.stringify(otherTab))

  savePhrase('call it a day', 'nghỉ tay')

  expect(listedPhrases()).toEqual(['call it a daynghỉ tay', 'break the icebắt chuyện'])
})

test('shows edit and delete only in the details of a phrase', () => {
  render(<App />)
  savePhrase('call it a day', 'nghỉ tay')
  expect(screen.queryByRole('button', { name: /^(Edit|Delete)/ })).toBeNull()

  const details = openDetails('call it a day')

  expect(details.getByText('call it a day')).toBeDefined()
  expect(details.getByText('nghỉ tay')).toBeDefined()
  expect(details.getAllByRole('button').map((button) => button.textContent)).toEqual(['', 'Edit', 'Delete'])
  fireEvent.click(details.getByRole('button', { name: 'Close' }))
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('returns focus to the card when its details close', async () => {
  render(<App />)
  savePhrase('call it a day', 'nghỉ tay')
  const card = screen.getByRole('button', { name: /^call it a day/ })
  card.focus()
  const details = openDetails('call it a day')
  await waitFor(() => expect(document.activeElement).toBe(details.getByRole('button', { name: 'Close' })))

  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await waitFor(() => expect(document.activeElement).toBe(card))
})

test('closes only the edit dialog on Escape', async () => {
  render(<App />)
  savePhrase('call it a day', 'nghỉ tay')
  const dialog = await openEditDialog('call it a day')

  fireEvent.keyDown(dialog.getByLabelText('Phrase'), { key: 'Escape' })

  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit phrase' })).toBeNull())
  expect(screen.getByRole('dialog', { name: 'Phrase details' })).toBeDefined()
})

test('deletes a phrase after confirming, also after the app is reopened', async () => {
  const { unmount } = render(<App />)
  savePhrase('break the ice', 'bắt chuyện')
  savePhrase('call it a day', 'nghỉ tay')

  const dialog = await openDeleteDialog('break the ice')
  expect(dialog.getByText('break the ice')).toBeDefined()
  fireEvent.click(dialog.getByRole('button', { name: 'Delete' }))

  expect(screen.queryByRole('dialog')).toBeNull()
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay'])
  unmount()
  render(<App />)
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay'])
})

test('keeps the phrase when the delete is cancelled', async () => {
  const { unmount } = render(<App />)
  savePhrase('call it a day', 'nghỉ tay')

  const dialog = await openDeleteDialog('call it a day')
  fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }))

  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Delete this phrase?' })).toBeNull())
  expect(screen.getByRole('dialog', { name: 'Phrase details' })).toBeDefined()
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay'])
  unmount()
  render(<App />)
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay'])
})

test('keeps the phrase and shows a message when the browser refuses the delete', async () => {
  render(<App />)
  savePhrase('call it a day', 'nghỉ tay')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError')
  })

  const dialog = await openDeleteDialog('call it a day')
  fireEvent.click(dialog.getByRole('button', { name: 'Delete' }))

  expect(dialog.getByRole('alert').textContent).toBe('Could not delete. The browser refused to store the change.')
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay'])
})

test('keeps phrases saved in another tab when deleting', async () => {
  render(<App />)
  savePhrase('call it a day', 'nghỉ tay')
  const stored = JSON.parse(localStorage.getItem('ten-minutes.phrases')!)
  const otherTab = { id: '1', text: 'break the ice', meaning: 'bắt chuyện' }
  localStorage.setItem('ten-minutes.phrases', JSON.stringify([otherTab, ...stored]))

  const dialog = await openDeleteDialog('call it a day')
  fireEvent.click(dialog.getByRole('button', { name: 'Delete' }))

  expect(listedPhrases()).toEqual(['break the icebắt chuyện'])
})

test('edits a phrase in place, also after the app is reopened', async () => {
  const { unmount } = render(<App />)
  savePhrase('brake the ice', 'bắt chuyện')
  savePhrase('call it a day', 'nghỉ tay')

  const dialog = await openEditDialog('brake the ice')
  expect(typedInDialog(dialog)).toEqual(['brake the ice', 'bắt chuyện'])
  typeInDialog(dialog, ' break the ice ', ' phá băng ')
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))

  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit phrase' })).toBeNull())
  const details = within(screen.getByRole('dialog', { name: 'Phrase details' }))
  expect(details.getByText('break the ice')).toBeDefined()
  expect(details.getByText('phá băng')).toBeDefined()
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay', 'break the icephá băng'])
  unmount()
  render(<App />)
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay', 'break the icephá băng'])
})

test('keeps the phrase when the edit is cancelled', async () => {
  render(<App />)
  savePhrase('call it a day', 'nghỉ tay')
  const stored = localStorage.getItem('ten-minutes.phrases')

  const dialog = await openEditDialog('call it a day')
  typeInDialog(dialog, 'break the ice', 'bắt chuyện')
  fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }))

  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit phrase' })).toBeNull())
  expect(openDetails('call it a day').getByText('nghỉ tay')).toBeDefined()
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay'])
  expect(localStorage.getItem('ten-minutes.phrases')).toBe(stored)
  expect(typedInDialog(await openEditDialog('call it a day'))).toEqual(['call it a day', 'nghỉ tay'])
})

test.each([
  { phrase: '', meaning: 'nghỉ tay', messages: ['Enter a phrase.'] },
  { phrase: 'call it a day', meaning: '', messages: ['Enter a meaning.'] },
  { phrase: '  ', meaning: '  ', messages: ['Enter a phrase.', 'Enter a meaning.'] },
])('does not save an edit to "$phrase" with meaning "$meaning"', async ({ phrase, meaning, messages }) => {
  render(<App />)
  savePhrase('call it a day', 'nghỉ tay')
  const stored = localStorage.getItem('ten-minutes.phrases')

  const dialog = await openEditDialog('call it a day')
  typeInDialog(dialog, phrase, meaning)
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))

  expect(dialog.getAllByRole('alert').map((alert) => alert.textContent)).toEqual(messages)
  expect(localStorage.getItem('ten-minutes.phrases')).toBe(stored)
})

test('keeps the typed edit when the browser cannot store it', async () => {
  render(<App />)
  savePhrase('call it a day', 'nghỉ tay')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError')
  })

  const dialog = await openEditDialog('call it a day')
  typeInDialog(dialog, 'break the ice', 'bắt chuyện')
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))

  expect(dialog.getByRole('alert').textContent).toBe('Could not save. The browser refused to store the phrase.')
  expect(typedInDialog(dialog)).toEqual(['break the ice', 'bắt chuyện'])
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay'])
})

test('keeps phrases saved in another tab when editing', async () => {
  render(<App />)
  savePhrase('call it a day', 'nghỉ tay')
  const stored = JSON.parse(localStorage.getItem('ten-minutes.phrases')!)
  const otherTab = { id: '1', text: 'break the ice', meaning: 'bắt chuyện' }
  localStorage.setItem('ten-minutes.phrases', JSON.stringify([otherTab, ...stored]))

  const dialog = await openEditDialog('call it a day')
  typeInDialog(dialog, 'call it a night', 'đi ngủ')
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))

  expect(listedPhrases()).toEqual(['break the icebắt chuyện', 'call it a nightđi ngủ'])
})

test('imports new phrases on top and skips listed ones, also after the app is reopened', async () => {
  const { container, unmount } = render(<App />)
  savePhrase('call it a day', 'nghỉ tay')

  importCsv(container, 'phrase,meaning\nbreak the ice,bắt chuyện\nCall It A Day,khác\nno worries,không sao\nNo worries,khác')

  expect((await screen.findByRole('status')).textContent).toBe('Phrases added: 2. Already in the list: 2.')
  const expected = ['break the icebắt chuyện', 'no worrieskhông sao', 'call it a daynghỉ tay']
  expect(listedPhrases()).toEqual(expected)
  unmount()
  render(<App />)
  expect(listedPhrases()).toEqual(expected)
})

test('shows no page controls for 10 phrases', () => {
  storePhrases(10)
  render(<App />)

  expect(listedPhrases()).toHaveLength(10)
  expect(screen.queryByRole('navigation')).toBeNull()
})

test('splits more than 10 phrases into pages and scrolls to the top of the list', () => {
  storePhrases(11)
  render(<App />)
  expect(listedPhrases()).toHaveLength(10)
  expect(currentPage()).toBe('1')

  const scrollIntoView = openPage(2)

  expect(listedPhrases()).toEqual(['phrase 11-'])
  expect(currentPage()).toBe('2')
  expect(scrollIntoView.mock.contexts).toEqual([screen.getByRole('list')])
  fireEvent.click(screen.getByRole('button', { name: 'Previous page' }))
  expect(currentPage()).toBe('1')
  fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
  expect(currentPage()).toBe('2')
})

test('shows the first page after adding a phrase', () => {
  storePhrases(11)
  render(<App />)
  openPage(2)

  savePhrase('call it a day', 'nghỉ tay')

  expect(currentPage()).toBe('1')
  expect(listedPhrases()[0]).toBe('call it a daynghỉ tay')
})

test('shows the first page after an import', async () => {
  storePhrases(11)
  const { container } = render(<App />)
  openPage(2)

  importCsv(container, 'call it a day,nghỉ tay')

  await screen.findByRole('status')
  expect(currentPage()).toBe('1')
  expect(listedPhrases()[0]).toBe('call it a daynghỉ tay')
})

test('stays on the page after an edit and a delete, until the page is empty', async () => {
  storePhrases(12)
  render(<App />)
  openPage(2)

  const editDialog = await openEditDialog('phrase 11')
  typeInDialog(editDialog, 'call it a day', 'nghỉ tay')
  fireEvent.click(editDialog.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit phrase' })).toBeNull())
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(currentPage()).toBe('2')
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay', 'phrase 12-'])

  fireEvent.click((await openDeleteDialog('phrase 12')).getByRole('button', { name: 'Delete' }))
  expect(currentPage()).toBe('2')
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay'])

  fireEvent.click((await openDeleteDialog('call it a day')).getByRole('button', { name: 'Delete' }))
  expect(listedPhrases()).toHaveLength(10)
  expect(listedPhrases()[0]).toBe('phrase 1-')
  expect(screen.queryByRole('navigation')).toBeNull()
})

test('shows the first page of the results while searching, and all phrases when cleared', () => {
  storePhrases(31)
  render(<App />)
  openPage(2)

  fireEvent.change(searchBox(), { target: { value: 'PHRASE 1' } })
  expect(currentPage()).toBe('1')
  expect(listedPhrases().slice(0, 2)).toEqual(['phrase 1-', 'phrase 10-'])
  openPage(2)
  expect(listedPhrases()).toEqual(['phrase 19-'])

  fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))
  expect(searchBox().value).toBe('')
  expect(document.activeElement).toBe(searchBox())
  expect(currentPage()).toBe('1')
  expect(listedPhrases()[1]).toBe('phrase 2-')
  expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull()
})

test('says that nothing matches the search, unlike an empty list', () => {
  render(<App />)
  expect(screen.queryByRole('textbox')).toBeNull()
  savePhrase('call it a day', 'nghỉ tay')

  fireEvent.change(searchBox(), { target: { value: 'break the ice' } })

  expect(screen.getByText('No phrases match your search.')).toBeDefined()
  expect(screen.queryByText('No phrases yet.')).toBeNull()
  expect(listedPhrases()).toEqual([])
})

test('clears the search after adding or importing, so the new phrase is shown', async () => {
  storePhrases(1)
  const { container } = render(<App />)

  fireEvent.change(searchBox(), { target: { value: 'phrase' } })
  savePhrase('call it a day', 'nghỉ tay')
  expect(searchBox().value).toBe('')
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay', 'phrase 1-'])

  fireEvent.change(searchBox(), { target: { value: 'phrase' } })
  importCsv(container, 'break the ice,bắt chuyện')
  await screen.findByRole('status')
  expect(searchBox().value).toBe('')
  expect(listedPhrases()[0]).toBe('break the icebắt chuyện')
})

test('keeps the search after deleting a result', async () => {
  storePhrases(12)
  render(<App />)
  fireEvent.change(searchBox(), { target: { value: 'phrase 1' } })

  fireEvent.click((await openDeleteDialog('phrase 11')).getByRole('button', { name: 'Delete' }))

  expect(searchBox().value).toBe('phrase 1')
  expect(listedPhrases()).toEqual(['phrase 1-', 'phrase 10-', 'phrase 12-'])
})

test('imports nothing from a file with a bad row', async () => {
  const { container } = render(<App />)
  savePhrase('call it a day', 'nghỉ tay')
  const stored = localStorage.getItem('ten-minutes.phrases')

  importCsv(container, 'break the ice,bắt chuyện\nno worries,')

  expect((await screen.findByRole('alert')).textContent).toBe('Nothing was imported. Row 2 has no meaning.')
  expect(localStorage.getItem('ten-minutes.phrases')).toBe(stored)
})

test('imports nothing when the browser cannot store it', async () => {
  const { container } = render(<App />)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError')
  })

  importCsv(container, 'break the ice,bắt chuyện')

  expect((await screen.findByRole('alert')).textContent).toBe('Nothing was imported. The browser refused to store the phrases.')
  expect(listedPhrases()).toEqual([])
})

// Today is 10 March 2026. Only the dates are faked, so waiting still works.
function startStudy(phrases: { text: string; timesRemembered?: number; dueDate?: string }[]) {
  vi.useFakeTimers({ now: new Date(2026, 2, 10, 12), toFake: ['Date'] })
  localStorage.setItem('ten-minutes.phrases', JSON.stringify(phrases.map((phrase) => ({ id: phrase.text, meaning: `${phrase.text} meaning`, ...phrase }))))
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Study' }))
}

function markCard(phrase: string, mark: 'Forgot' | 'Remembered') {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${phrase}`) }))
  fireEvent.click(screen.getByRole('button', { name: mark }))
}

test('studies only due and new phrases, with the meaning hidden until the card is pressed', () => {
  startStudy([
    { text: 'new' },
    { text: 'today', timesRemembered: 1, dueDate: '2026-03-10' },
    { text: 'tomorrow', timesRemembered: 1, dueDate: '2026-03-11' },
    { text: 'overdue', timesRemembered: 1, dueDate: '2026-02-28' },
  ])
  expect(document.activeElement).toBe(screen.getByRole('button', { name: /^overdue/ }))
  expect(screen.queryByText('overdue meaning')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Remembered' })).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: /^overdue/ }))
  expect(screen.getByText('overdue meaning')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Remembered' }))
  expect(screen.queryByText('today meaning')).toBeNull()
  markCard('today', 'Remembered')
  markCard('new', 'Remembered')

  expect(screen.getByText('No phrases are due today.')).toBeDefined()
  expect(screen.getByText('Next due: Wednesday 11 March')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Back to phrases' }))
  expect(listedPhrases()).toHaveLength(4)
})

test('studies at most 20 phrases in a session, shows how many are left, and offers the rest', () => {
  startStudy(Array.from({ length: 25 }, (_, i) => ({ text: `phrase ${i + 1}.` })))
  expect(screen.getByRole('heading', { name: 'Study · 20 left' })).toBeDefined()

  markCard('phrase 1\\.', 'Forgot')
  expect(screen.getByRole('heading', { name: 'Study · 20 left' })).toBeDefined()
  markCard('phrase 2\\.', 'Remembered')
  expect(screen.getByRole('heading', { name: 'Study · 19 left' })).toBeDefined()
  for (let i = 3; i <= 20; i++) markCard(`phrase ${i}\\.`, 'Remembered')
  markCard('phrase 1\\.', 'Remembered')

  expect(screen.getByText('Session finished. 5 more phrases are due today.')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Study more' }))
  expect(screen.getByRole('heading', { name: 'Study · 5 left' })).toBeDefined()
  markCard('phrase 21\\.', 'Remembered')
})

test('shows no next due date without phrases', () => {
  startStudy([])

  expect(screen.getByText('No phrases are due today.')).toBeDefined()
  expect(screen.queryByText(/^Next due/)).toBeNull()
})

test('brings a forgotten phrase back in the session, then starts it again at 1 day', () => {
  startStudy([{ text: 'first', timesRemembered: 3, dueDate: '2026-03-10' }, { text: 'second' }])

  markCard('first', 'Forgot')
  markCard('second', 'Remembered')
  markCard('first', 'Remembered')

  expect(screen.getByText('No phrases are due today.')).toBeDefined()
  expect(JSON.parse(localStorage.getItem('ten-minutes.phrases')!)[0]).toMatchObject({ timesRemembered: 1, dueDate: '2026-03-11' })
})

test('keeps marks when the app is reopened during a session, also after an edit', async () => {
  startStudy([{ text: 'first' }, { text: 'second' }, { text: 'third' }])
  markCard('first', 'Remembered')
  markCard('second', 'Forgot')
  cleanup()
  render(<App />)
  const dialog = await openEditDialog('first')
  typeInDialog(dialog, 'changed', 'khác')
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))
  cleanup()
  render(<App />)

  fireEvent.click(screen.getByRole('button', { name: 'Study' }))

  markCard('second', 'Remembered')
  markCard('third', 'Remembered')
  expect(screen.getByText('No phrases are due today.')).toBeDefined()
})

test('stays on the card when the browser cannot store the mark', () => {
  startStudy([{ text: 'first' }, { text: 'second' }])
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError')
  })

  markCard('first', 'Remembered')

  expect(screen.getByRole('alert').textContent).toBe('Could not save. The browser refused to store your answer.')
  expect(screen.getByText('first meaning')).toBeDefined()
})

function openSettings() {
  fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Settings' }))
  return { ...dialog, size: dialog.getByLabelText<HTMLInputElement>('Cards per study session') }
}

function saveSessionSize(size: string) {
  const dialog = openSettings()
  fireEvent.change(dialog.size, { target: { value: size } })
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))
  return dialog
}

function studyHeading() {
  fireEvent.click(screen.getByRole('button', { name: 'Study' }))
  return screen.getByRole('heading', { level: 2 }).textContent
}

test('studies the number of phrases chosen in the settings, also after the app is reopened', () => {
  storePhrases(30)
  render(<App />)
  expect(openSettings().size.value).toBe('20')
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

  saveSessionSize('5')

  expect(screen.queryByRole('dialog')).toBeNull()
  expect(studyHeading()).toBe('Study · 5 left')
  expect(screen.queryByRole('button', { name: 'Settings' })).toBeNull()
  for (let i = 1; i <= 5; i++) markCard(`phrase ${i}`, 'Remembered')
  fireEvent.click(screen.getByRole('button', { name: 'Study more' }))
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Study · 5 left')
  cleanup()
  render(<App />)
  expect(openSettings().size.value).toBe('5')
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(studyHeading()).toBe('Study · 5 left')
})

test.each(['', '0', '101', '2.5', 'ten'])('does not save "%s" as the session size', (size) => {
  render(<App />)

  const dialog = saveSessionSize(size)

  expect(dialog.getByRole('alert').textContent).toBe('Enter a whole number from 1 to 100.')
  expect(localStorage.getItem('ten-minutes.settings')).toBeNull()
})

test('keeps the session size when the change is cancelled', () => {
  render(<App />)
  const dialog = openSettings()
  fireEvent.change(dialog.size, { target: { value: '5' } })

  fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }))

  expect(openSettings().size.value).toBe('20')
})

test('keeps the session size and shows a message when the browser cannot store it', () => {
  storePhrases(30)
  render(<App />)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError')
  })

  const dialog = saveSessionSize('5')

  expect(dialog.getByRole('alert').textContent).toBe('Could not save. The browser refused to store the setting.')
  fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
  expect(studyHeading()).toBe('Study · 20 left')
})

test.each(['damaged', 'null', '{"sessionSize":0}'])('uses 20 phrases when the stored settings are %s', (stored) => {
  localStorage.setItem('ten-minutes.settings', stored)
  render(<App />)

  expect(openSettings().size.value).toBe('20')
})

test('follows the device between light and dark mode while open', () => {
  const device = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal('matchMedia', () => device)
  render(<App />)
  expect(document.documentElement.dataset.mantineColorScheme).toBe('light')

  device.dispatchEvent(Object.assign(new Event('change'), { matches: true }))

  expect(document.documentElement.dataset.mantineColorScheme).toBe('dark')
})

function openList(name: 'Phrases' | 'Vocabulary') {
  fireEvent.click(screen.getByRole('radio', { name }))
}

function saveWord(word: string, meaning: string, details: Record<string, string> = {}) {
  fireEvent.click(screen.getByRole('button', { name: 'Add word' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Add word' }))
  for (const [label, value] of Object.entries({ Word: word, Meaning: meaning, ...details })) {
    fireEvent.change(dialog.getByLabelText(label), { target: { value } })
  }
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))
}

function openWord(word: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${word}`) }))
  return screen.getByRole('dialog', { name: 'Word details' })
}

test('lists saved words, newest first, also after the app is reopened', () => {
  const { unmount } = render(<App />)
  openList('Vocabulary')
  expect(screen.getByText('No words yet.')).toBeDefined()

  saveWord(' village ', ' ngôi làng ')
  saveWord('river', 'dòng sông')
  expect(listedPhrases()).toEqual(['riverdòng sông', 'villagengôi làng'])
  unmount()
  render(<App />)
  openList('Vocabulary')

  expect(listedPhrases()).toEqual(['riverdòng sông', 'villagengôi làng'])
})

test.each([
  { word: '', meaning: 'dòng sông', message: 'Enter a word.' },
  { word: 'river', meaning: ' ', message: 'Enter a meaning.' },
])('does not save the word "$word" with meaning "$meaning"', ({ word, meaning, message }) => {
  render(<App />)
  openList('Vocabulary')

  saveWord(word, meaning)

  expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([message])
  expect(localStorage).toHaveLength(0)
})

test('keeps words and phrases apart, and leaves stored phrases unchanged', () => {
  const stored = JSON.stringify([{ id: '1', text: 'call it a day', meaning: 'nghỉ tay', timesRemembered: 2, dueDate: '2026-03-10' }])
  localStorage.setItem('ten-minutes.phrases', stored)
  render(<App />)

  openList('Vocabulary')
  saveWord('river', 'dòng sông')
  expect(listedPhrases()).toEqual(['riverdòng sông'])
  openList('Phrases')

  expect(listedPhrases()).toEqual(['call it a daynghỉ tay'])
  expect(localStorage.getItem('ten-minutes.phrases')).toBe(stored)
})

test('shows the full word and meaning when a word is pressed', () => {
  render(<App />)
  openList('Vocabulary')
  saveWord('river', 'dòng sông')

  fireEvent.click(screen.getByRole('button', { name: /^river/ }))

  const details = within(screen.getByRole('dialog', { name: 'Word details' }))
  expect(details.getByText('river')).toBeDefined()
  expect(details.getByText('dòng sông')).toBeDefined()
  expect(details.getAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent)).toEqual(['Close', 'Edit', 'Delete'])
})

test('shows only the details that were entered, also after the app is reopened', () => {
  const { unmount } = render(<App />)
  openList('Vocabulary')
  saveWord('river', 'dòng sông', {
    'Pronunciation (optional)': ' /ˈrɪvə/ ',
    'Part of speech (optional)': 'noun',
    'Example (optional)': ' We swam in the river. ',
  })
  saveWord('swim', 'bơi', { 'Part of speech (optional)': 'verb', 'Example (optional)': '  ' })
  // The cards in the list stay short.
  expect(listedPhrases()).toEqual(['swimbơi', 'riverdòng sông'])
  unmount()
  render(<App />)
  openList('Vocabulary')

  expect(openWord('river').textContent).toBe('Word detailsriver/ˈrɪvə/noundòng sôngWe swam in the river.EditDelete')
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(openWord('swim').textContent).toBe('Word detailsswimverbbơiEditDelete')
})

test('offers eight parts of speech, and asks for details only for words', () => {
  render(<App />)
  expect(openAddDialog().getAllByRole('textbox')).toHaveLength(2)
  expect(screen.queryByRole('combobox')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  openList('Vocabulary')

  fireEvent.click(screen.getByRole('button', { name: 'Add word' }))

  const options = within(screen.getByLabelText('Part of speech (optional)')).getAllByRole<HTMLOptionElement>('option')
  expect(options.map((option) => option.value)).toEqual([
    '', 'noun', 'verb', 'adjective', 'adverb', 'pronoun', 'preposition', 'conjunction', 'interjection',
  ])
})

test('opens a word saved without details', () => {
  localStorage.setItem('ten-minutes.words', JSON.stringify([{ id: '1', text: 'river', meaning: 'dòng sông' }]))
  render(<App />)
  openList('Vocabulary')

  expect(openWord('river').textContent).toBe('Word detailsriverdòng sôngEditDelete')
})

const WORD_FIELDS = ['Word', 'Meaning', 'Pronunciation (optional)', 'Part of speech (optional)', 'Example (optional)']
const SWIM = { id: '2', text: 'swim', meaning: 'bơi' }
const RIVER = { id: '1', text: 'river', meaning: 'dòng sông', timesRemembered: 2, dueDate: '2026-03-10' }
const RIVER_DETAILS = { pronunciation: '/ˈrɪvə/', partOfSpeech: 'noun', example: 'We swam in the river.' }

// Stores "swim" (newest) and "river", which has details and study progress, and edits "river".
async function openWordEdit() {
  localStorage.setItem('ten-minutes.words', JSON.stringify([SWIM, { ...RIVER, ...RIVER_DETAILS }]))
  const { unmount } = render(<App />)
  openList('Vocabulary')
  fireEvent.click(within(openWord('river')).getByRole('button', { name: 'Edit' }))
  return { unmount, dialog: within(await screen.findByRole('dialog', { name: 'Edit word' })) }
}

function typeWord(dialog: Dialog, values: string[]) {
  WORD_FIELDS.forEach((label, i) => fireEvent.change(dialog.getByLabelText(label), { target: { value: values[i] } }))
}

function storedWords() {
  return JSON.parse(localStorage.getItem('ten-minutes.words')!)
}

test('edits every field of a word in place, keeping its progress, also after the app is reopened', async () => {
  const phrases = JSON.stringify([{ id: '1', text: 'call it a day', meaning: 'nghỉ tay' }])
  localStorage.setItem('ten-minutes.phrases', phrases)
  const { unmount, dialog } = await openWordEdit()
  expect(WORD_FIELDS.map((label) => dialog.getByLabelText<HTMLInputElement>(label).value)).toEqual([
    'river', 'dòng sông', '/ˈrɪvə/', 'noun', 'We swam in the river.',
  ])

  typeWord(dialog, [' flow ', ' chảy ', ' /fləʊ/ ', 'verb', ' Rivers flow. '])
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))

  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit word' })).toBeNull())
  const details = 'Word detailsflow/fləʊ/verbchảyRivers flow.EditDelete'
  expect(screen.getByRole('dialog', { name: 'Word details' }).textContent).toBe(details)
  expect(listedPhrases()).toEqual(['swimbơi', 'flowchảy'])
  expect(storedWords()).toEqual([
    SWIM,
    { ...RIVER, text: 'flow', meaning: 'chảy', pronunciation: '/fləʊ/', partOfSpeech: 'verb', example: 'Rivers flow.' },
  ])
  expect(localStorage.getItem('ten-minutes.phrases')).toBe(phrases)
  unmount()
  render(<App />)
  openList('Vocabulary')
  expect(listedPhrases()).toEqual(['swimbơi', 'flowchảy'])
  expect(openWord('flow').textContent).toBe(details)
})

test('removes the details that an edit leaves empty', async () => {
  const { dialog } = await openWordEdit()

  typeWord(dialog, ['river', 'dòng sông', '', '', ' '])
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))

  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit word' })).toBeNull())
  expect(screen.getByRole('dialog', { name: 'Word details' }).textContent).toBe('Word detailsriverdòng sôngEditDelete')
  expect(storedWords()).toEqual([SWIM, RIVER])
})

test.each([
  { word: 'flow', meaning: 'chảy', button: 'Cancel', messages: [] },
  { word: ' ', meaning: 'chảy', button: 'Save', messages: ['Enter a word.'] },
  { word: 'flow', meaning: '', button: 'Save', messages: ['Enter a meaning.'] },
])('keeps the word when an edit to "$word" with meaning "$meaning" ends with $button', async ({ word, meaning, button, messages }) => {
  const { dialog } = await openWordEdit()

  typeWord(dialog, [word, meaning, '', 'verb', ''])
  fireEvent.click(dialog.getByRole('button', { name: button }))

  expect(screen.queryAllByRole('alert').map((alert) => alert.textContent)).toEqual(messages)
  expect(listedPhrases()).toEqual(['swimbơi', 'riverdòng sông'])
  expect(storedWords()).toEqual([SWIM, { ...RIVER, ...RIVER_DETAILS }])
})

async function openWordDelete(word: string) {
  fireEvent.click(within(openWord(word)).getByRole('button', { name: 'Delete' }))
  return within(await screen.findByRole('dialog', { name: 'Delete this word?' }))
}

test('deletes only the word that is confirmed, also after the app is reopened', async () => {
  // The phrase has the same id as the deleted word.
  const phrases = JSON.stringify([{ id: SWIM.id, text: 'call it a day', meaning: 'nghỉ tay' }])
  localStorage.setItem('ten-minutes.phrases', phrases)
  localStorage.setItem('ten-minutes.words', JSON.stringify([SWIM, { ...RIVER, ...RIVER_DETAILS }]))
  const { unmount } = render(<App />)
  openList('Vocabulary')

  const dialog = await openWordDelete('swim')
  expect(dialog.getByText('swim')).toBeDefined()
  fireEvent.click(dialog.getByRole('button', { name: 'Delete' }))

  expect(screen.queryByRole('dialog')).toBeNull()
  expect(listedPhrases()).toEqual(['riverdòng sông'])
  expect(storedWords()).toEqual([{ ...RIVER, ...RIVER_DETAILS }])
  expect(localStorage.getItem('ten-minutes.phrases')).toBe(phrases)
  unmount()
  render(<App />)
  expect(listedPhrases()).toEqual(['call it a daynghỉ tay'])
  openList('Vocabulary')
  expect(listedPhrases()).toEqual(['riverdòng sông'])
})

test('keeps the word when the delete is cancelled', async () => {
  localStorage.setItem('ten-minutes.words', JSON.stringify([SWIM]))
  render(<App />)
  openList('Vocabulary')

  const dialog = await openWordDelete('swim')
  fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }))

  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Delete this word?' })).toBeNull())
  expect(screen.getByRole('dialog', { name: 'Word details' })).toBeDefined()
  expect(listedPhrases()).toEqual(['swimbơi'])
  expect(storedWords()).toEqual([SWIM])
})

test('does not study a deleted word', async () => {
  openVocabulary([{ text: 'swim' }, { text: 'river' }])

  fireEvent.click((await openWordDelete('swim')).getByRole('button', { name: 'Delete' }))

  expect(studyHeading()).toBe('Study · 1 left')
  markCard('river', 'Remembered')
  expect(screen.getByText('No words are due today.')).toBeDefined()
})

test('hides the switch between lists during a study session', () => {
  startStudy([{ text: 'new' }])
  expect(screen.queryByRole('radio')).toBeNull()
})

// Today is 10 March 2026, as in startStudy.
function openVocabulary(words: { text: string; timesRemembered?: number; dueDate?: string; example?: string }[]) {
  vi.useFakeTimers({ now: new Date(2026, 2, 10, 12), toFake: ['Date'] })
  localStorage.setItem('ten-minutes.words', JSON.stringify(words.map((word) => ({ id: word.text, meaning: `${word.text} meaning`, ...word }))))
  render(<App />)
  openList('Vocabulary')
}

test('studies only due and new words, up to the number in the settings, and phrases apart from them', () => {
  storePhrases(1)
  openVocabulary([
    { text: 'new' },
    { text: 'today', timesRemembered: 1, dueDate: '2026-03-10' },
    { text: 'tomorrow', timesRemembered: 1, dueDate: '2026-03-11' },
    { text: 'overdue', timesRemembered: 1, dueDate: '2026-02-28' },
  ])
  saveSessionSize('2')

  expect(studyHeading()).toBe('Study · 2 left')
  markCard('overdue', 'Remembered')
  markCard('today', 'Remembered')
  expect(screen.getByText('Session finished. 1 more word is due today.')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Study more' }))
  markCard('new', 'Remembered')
  expect(screen.getByText('No words are due today.')).toBeDefined()
  expect(screen.getByText('Next due: Wednesday 11 March')).toBeDefined()

  fireEvent.click(screen.getByRole('button', { name: 'Back to words' }))
  expect(listedPhrases()).toHaveLength(4)
  openList('Phrases')
  expect(studyHeading()).toBe('Study · 1 left')
  expect(screen.getByRole('button', { name: /^phrase 1/ })).toBeDefined()
})

test('shows only the word on a card, then its meaning and the details it has', () => {
  const details = { pronunciation: '/ˈrɪvə/', partOfSpeech: 'noun', example: 'We swam in the river.' }
  openVocabulary([{ text: 'river', ...details }, { text: 'swim' }])
  studyHeading()

  const card = screen.getByRole('button', { name: /^river/ })
  expect(card.textContent).toBe('riverPress to see the meaning')
  fireEvent.click(card)
  expect(card.textContent).toBe('river/ˈrɪvə/nounriver meaningWe swam in the river.')
  fireEvent.click(screen.getByRole('button', { name: 'Remembered' }))

  fireEvent.click(screen.getByRole('button', { name: /^swim/ }))
  expect(screen.getByRole('button', { name: /^swim/ }).textContent).toBe('swimswim meaning')
})

test('plans words like phrases, and keeps their marks when the app is reopened during a session', () => {
  storePhrases(1)
  const phrases = localStorage.getItem('ten-minutes.phrases')
  const dueDate = '2026-03-10'
  openVocabulary([
    ...[1, 2, 3, 4, 5].map((timesRemembered) => ({ text: `step ${timesRemembered}`, timesRemembered, dueDate })),
    { text: 'forgotten', timesRemembered: 3, dueDate },
    { text: 'new' },
    { text: 'left' },
  ])
  studyHeading()

  for (const step of [1, 2, 3, 4, 5]) markCard(`step ${step}`, 'Remembered')
  markCard('forgotten', 'Forgot')
  markCard('new', 'Remembered')
  markCard('left', 'Forgot')
  markCard('forgotten', 'Remembered')
  cleanup()
  render(<App />)
  openList('Vocabulary')

  expect(studyHeading()).toBe('Study · 1 left')
  expect(screen.getByRole('button', { name: /^left/ })).toBeDefined()
  const words: { dueDate: string }[] = JSON.parse(localStorage.getItem('ten-minutes.words')!)
  expect(words.map((word) => word.dueDate)).toEqual([
    '2026-03-13', '2026-03-17', '2026-03-24', '2026-04-09', '2026-04-09', '2026-03-11', '2026-03-11', '2026-03-10',
  ])
  expect(localStorage.getItem('ten-minutes.phrases')).toBe(phrases)
})

test('shows no next due date without words', () => {
  openVocabulary([])
  studyHeading()

  expect(screen.getByText('No words are due today.')).toBeDefined()
  expect(screen.queryByText(/^Next due/)).toBeNull()
})
