import { CloseButton, Pagination, SimpleGrid, Text, TextInput } from '@mantine/core'
import { useRef } from 'react'
import PhraseCard from './PhraseCard.tsx'
import type { Phrase, WordDetails } from './phraseStorage.ts'
import { searchPhrases } from './searchPhrases.ts'

const PAGE_SIZE = 10

type Props = {
  phrases: Phrase[]
  search: string
  onSearchChange: (search: string) => void
  page: number
  onPageChange: (page: number) => void
  onEdit: (id: string, text: string, meaning: string, details: WordDetails) => boolean
  onDelete: (id: string) => boolean
}

function PhraseList({ phrases, search, onSearchChange, page, onPageChange, onEdit, onDelete }: Readonly<Props>) {
  const searchBox = useRef<HTMLInputElement>(null)
  // Mantine types the ref of a SimpleGrid as a div, also when it renders a ul.
  const list = useRef<HTMLDivElement>(null)

  if (phrases.length === 0) {
    return <Text c="dimmed" ta="center">No phrases yet.</Text>
  }

  const found = searchPhrases(phrases, search)
  const pageCount = Math.ceil(found.length / PAGE_SIZE)
  // The page may be gone after a delete.
  const shownPage = Math.min(page, pageCount)

  function openPage(newPage: number) {
    onPageChange(newPage)
    list.current?.scrollIntoView()
  }

  function clearSearch() {
    onSearchChange('')
    searchBox.current?.focus()
  }

  return (
    <>
      <TextInput
        ref={searchBox}
        aria-label="Search phrases"
        placeholder="Search phrases"
        size="md"
        mb="lg"
        autoComplete="off"
        value={search}
        onChange={(event) => onSearchChange(event.currentTarget.value)}
        rightSectionWidth={44}
        rightSection={search && <CloseButton variant="transparent" size={44} aria-label="Clear search" onClick={clearSearch} />}
      />
      {/* Always on the page, so that screen readers announce the message when it appears. */}
      <div aria-live="polite">
        {found.length === 0 && <Text c="dimmed" ta="center">No phrases match your search.</Text>}
      </div>
      {/* Safari drops the list role when the bullets are hidden, so set it for VoiceOver. */}
      <SimpleGrid component="ul" ref={list} role="list" cols={2} spacing="sm" m={0} p={0} style={{ listStyle: 'none', scrollMarginTop: 'var(--mantine-spacing-md)' }}>
        {found.slice((shownPage - 1) * PAGE_SIZE, shownPage * PAGE_SIZE).map((phrase) => (
          <li key={phrase.id}>
            <PhraseCard phrase={phrase} onEdit={onEdit} onDelete={onDelete} />
          </li>
        ))}
      </SimpleGrid>
      {pageCount > 1 && (
        <nav aria-label="Pages">
          {/* No siblings, a small gap and no padding, so the buttons fit in one row on a phone. */}
          <Pagination
            total={pageCount}
            value={shownPage}
            onChange={openPage}
            siblings={0}
            size={44}
            gap={4}
            mt="lg"
            styles={{
              root: { display: 'flex', justifyContent: 'center' },
              // A size in pixels also sets the font size.
              control: { padding: 0, fontSize: 'var(--mantine-font-size-md)' },
            }}
            getControlProps={(control) => ({ 'aria-label': `${control === 'next' ? 'Next' : 'Previous'} page` })}
          />
        </nav>
      )}
    </>
  )
}

export default PhraseList
