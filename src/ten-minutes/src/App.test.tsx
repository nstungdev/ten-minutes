import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import App from './App.tsx'

afterEach(cleanup)

function savePhrase(phrase: string, meaning: string) {
  fireEvent.change(screen.getByLabelText('Phrase'), { target: { value: phrase } })
  fireEvent.change(screen.getByLabelText('Meaning'), { target: { value: meaning } })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
}

function listedPhrases() {
  return screen.queryAllByRole('listitem').map((item) => item.textContent)
}

test('shows the app name and an empty phrase list message', () => {
  render(<App />)

  expect(screen.getByRole('heading', { name: 'ten-minutes' })).toBeDefined()
  expect(screen.getByText('No phrases yet.')).toBeDefined()
})

test('shows no demo links or images', () => {
  const { container } = render(<App />)

  expect(container.querySelectorAll('a, img, svg')).toHaveLength(0)
})

test('lists saved phrases, newest first, and clears the form', () => {
  render(<App />)

  savePhrase('  break the ice ', ' bắt chuyện ')
  savePhrase('call it a day', 'nghỉ tay')

  expect(listedPhrases()).toEqual(['call it a daynghỉ tay', 'break the icebắt chuyện'])
  expect(screen.queryByText('No phrases yet.')).toBeNull()
  expect(screen.getByLabelText<HTMLInputElement>('Phrase').value).toBe('')
  expect(screen.getByLabelText<HTMLInputElement>('Meaning').value).toBe('')
})
