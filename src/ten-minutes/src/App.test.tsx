import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import App from './App.tsx'

afterEach(cleanup)

test('shows the app name and an empty phrase list message', () => {
  render(<App />)

  expect(screen.getByRole('heading', { name: 'ten-minutes' })).toBeDefined()
  expect(screen.getByText('No phrases yet.')).toBeDefined()
})

test('shows no demo links, images or buttons', () => {
  const { container } = render(<App />)

  expect(container.querySelectorAll('a, img, svg, button')).toHaveLength(0)
})
