import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import AddPhrase from './AddPhrase.tsx'

// Runs with the closing animation on, while the form is still on the screen.
test.each(['Save', 'Cancel'])('ignores a Save press while closing after %s', async (firstPress) => {
  const onAdd = vi.fn(() => true)
  const { unmount } = render(<MantineProvider><AddPhrase onAdd={onAdd} /></MantineProvider>)
  fireEvent.click(screen.getByRole('button', { name: 'Add phrase' }))
  fireEvent.change(await screen.findByLabelText('Phrase'), { target: { value: 'call it a day' } })
  fireEvent.change(screen.getByLabelText('Meaning'), { target: { value: 'nghỉ tay' } })

  fireEvent.click(screen.getByRole('button', { name: firstPress }))
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(onAdd).toHaveBeenCalledTimes(firstPress === 'Save' ? 1 : 0)
  unmount()
})
