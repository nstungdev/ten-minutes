import { MantineProvider } from '@mantine/core'
import { useState } from 'react'
import PhraseForm from './phrases/PhraseForm.tsx'
import { loadPhrases, updatePhrases } from './phrases/phraseStorage.ts'
import { cssVariablesResolver, theme } from './theme.ts'

function App() {
  const [phrases, setPhrases] = useState(loadPhrases)

  function addPhrase(text: string, meaning: string) {
    const newPhrase = { id: crypto.randomUUID(), text, meaning }
    const newPhrases = updatePhrases((stored) => [newPhrase, ...stored])
    if (!newPhrases) return false
    setPhrases(newPhrases)
    return true
  }

  return (
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver} defaultColorScheme="auto">
      <main>
        <h1>ten-minutes</h1>
        <PhraseForm onSave={addPhrase} />
        {phrases.length === 0 ? (
          <p>No phrases yet.</p>
        ) : (
          <ul className="phrase-list">
            {phrases.map((phrase) => (
              <li key={phrase.id}>
                <strong>{phrase.text}</strong>
                <span>{phrase.meaning}</span>
              </li>
            ))}
          </ul>
        )}
      </main>
    </MantineProvider>
  )
}

export default App
