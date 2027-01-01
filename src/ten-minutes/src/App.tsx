import { Affix, Alert, Button, Container, Group, Loader, MantineProvider, Paper, SegmentedControl, Text, Title } from '@mantine/core'
import { useState } from 'react'
import Account from './account/Account.tsx'
import CopyToAccount from './account/CopyToAccount.tsx'
import SignIn from './account/SignIn.tsx'
import { supabase } from './account/supabase.ts'
import { useLists } from './account/useLists.ts'
import { useUser } from './account/useUser.ts'
import AddPhrase from './phrases/AddPhrase.tsx'
import ImportPhrases from './phrases/ImportPhrases.tsx'
import type { CsvRow } from './phrases/parsePhraseCsv.ts'
import PhraseList from './phrases/PhraseList.tsx'
import type { Phrase, WordDetails } from './phrases/phraseStorage.ts'
import WordList from './phrases/WordList.tsx'
import Settings from './settings/Settings.tsx'
import { loadSessionSize, saveSessionSize } from './settings/settingsStorage.ts'
import { markPhrase } from './study/schedule.ts'
import StudySession from './study/StudySession.tsx'
import { cssVariablesResolver, theme } from './theme.ts'

type Props = {
  // The email, null when signed out, or undefined while not known yet.
  user: string | null | undefined
}

function Main({ user }: Readonly<Props>) {
  const [list, setList] = useState('Phrases')
  const { lists, loadFailed, loadAgain, saving, saveAgain, updateList, browserLists, missing, copying, copyToAccount } = useLists(user)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [studying, setStudying] = useState(false)
  const [sessionSize, setSessionSize] = useState(loadSessionSize)
  const kind = list === 'Vocabulary' ? 'word' : 'phrase'
  const notSaved = saving === 'failed' || saving === 'retrying'

  function changeSearch(newSearch: string) {
    setSearch(newSearch)
    setPage(1)
  }

  function addPhrase(text: string, meaning: string) {
    const newPhrase = { id: crypto.randomUUID(), text, meaning }
    if (!updateList((stored) => [newPhrase, ...stored], 'phrase')) return false
    // The new phrase may not match the search.
    changeSearch('')
    return true
  }

  function addWord(text: string, meaning: string, details: WordDetails) {
    return updateList((stored) => [{ id: crypto.randomUUID(), text, meaning, ...details }, ...stored], 'word')
  }

  function importPhrases(rows: CsvRow[]) {
    let added = 0
    const saved = updateList((stored) => {
      const known = new Set(stored.map((phrase) => phrase.text.toLowerCase()))
      const imported = rows
        .filter(({ text }) => {
          const isNew = !known.has(text.toLowerCase())
          known.add(text.toLowerCase())
          return isNew
        })
        .map((row) => ({ id: crypto.randomUUID(), ...row }))
      added = imported.length
      return [...imported, ...stored]
    }, 'phrase')
    if (!saved) return null
    changeSearch('')
    return added
  }

  // Changes an entry of the list that is open.
  function changeOne(id: string, change: (phrase: Phrase) => Phrase) {
    return updateList((stored) => stored.map((phrase) => (phrase.id === id ? change(phrase) : phrase)), kind)
  }

  function editPhrase(id: string, text: string, meaning: string, details: WordDetails) {
    return changeOne(id, (phrase) => ({ ...phrase, text, meaning, ...details }))
  }

  function deletePhrase(id: string) {
    return updateList((stored) => stored.filter((phrase) => phrase.id !== id), kind)
  }

  function saveMark(id: string, remembered: boolean) {
    return changeOne(id, (phrase) => markPhrase(phrase, remembered))
  }

  function changeSessionSize(size: number) {
    if (!saveSessionSize(size)) return false
    setSessionSize(size)
    return true
  }

  return (
    <>
      <Container component="main" pos="relative" size={512} px="md" pb={notSaved ? 90 : 'lg'}>
        {/* Smaller on the narrowest phones, to leave room for the account button. */}
        <Title ta="center" my="lg" fz="clamp(26px, 9vw, 34px)">ten-minutes</Title>
        {supabase && user && !studying && (
          <Account auth={supabase.auth} user={user} saving={saving} onSaveAgain={saveAgain} busy={copying === 'reading'}>
            {missing && (
              <CopyToAccount
                browserLists={browserLists}
                missing={missing}
                saved={saving === 'saved'}
                copying={copying}
                onCopy={copyToAccount}
              />
            )}
          </Account>
        )}
        {/* Keeps its space while studying, so that a double tap on Study does not press the first card. */}
        {(!supabase || user) && (
          <SegmentedControl
            aria-label="List"
            data={['Phrases', 'Vocabulary']}
            value={list}
            onChange={setList}
            size="md" fullWidth mb="md"
            style={{ visibility: studying ? 'hidden' : undefined }}
          />
        )}
        {supabase && user === null ? (
          <SignIn auth={supabase.auth} />
        ) : loadFailed ? (
          <Alert color="red" role="alert">
            <Text mb="sm">Could not load your phrases and words. Check your connection.</Text>
            <Button variant="default" size="md" onClick={loadAgain}>Try again</Button>
          </Alert>
        ) : !lists ? (
          <Loader display="block" mx="auto" mt="xl" aria-label="Loading" />
        ) : studying ? (
          <StudySession
            kind={kind}
            phrases={lists[kind]}
            sessionSize={sessionSize}
            onMark={saveMark}
            onClose={() => setStudying(false)}
          />
        ) : kind === 'word' ? (
          <>
            <Settings sessionSize={sessionSize} onSave={changeSessionSize} />
            <Button size="md" fullWidth mb="xs" onClick={() => setStudying(true)}>Study</Button>
            <Group mb="lg">
              <AddPhrase kind="word" onAdd={addWord} />
            </Group>
            <WordList words={lists.word} onEdit={editPhrase} onDelete={deletePhrase} />
          </>
        ) : (
          <>
            <Settings sessionSize={sessionSize} onSave={changeSessionSize} />
            <Button size="md" fullWidth mb="xs" onClick={() => setStudying(true)}>Study</Button>
            {/* The import hint and result take the full width below the two buttons. */}
            <Group gap="xs" mb="lg">
              <AddPhrase onAdd={addPhrase} />
              <ImportPhrases onImport={importPhrases} />
            </Group>
            <PhraseList
              phrases={lists.phrase}
              search={search}
              onSearchChange={changeSearch}
              page={page}
              onPageChange={setPage}
              onEdit={editPhrase}
              onDelete={deletePhrase}
            />
          </>
        )}
      </Container>
      {/* At the bottom, and small, so that it neither moves nor covers the study buttons. Dialogs cover it. */}
      {notSaved && (
        <Affix position={{ bottom: 8, left: 16, right: 16 }} zIndex={100}>
          <Paper role="alert" withBorder shadow="md" px="sm" py="xs" maw={480} mx="auto">
            <Group justify="space-between" wrap="nowrap">
              <Text size="sm" c="var(--mantine-color-error)">Not saved. Keep the app open.</Text>
              <Button variant="default" size="md" flex="none" loading={saving === 'retrying'} onClick={saveAgain}>Try again</Button>
            </Group>
          </Paper>
        </Affix>
      )}
    </>
  )
}

function App() {
  const user = useUser()
  return (
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver} defaultColorScheme="auto">
      {/* The key makes each sign-in start fresh, without the search or study session from before. */}
      <Main key={user ?? ''} user={user} />
    </MantineProvider>
  )
}

export default App
