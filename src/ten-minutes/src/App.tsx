import { useState } from 'react'
import PhraseForm from './phrases/PhraseForm.tsx'
import type { Phrase } from './phrases/phraseStorage.ts'

function App() {
  const [phrases, setPhrases] = useState<Phrase[]>([])

  function addPhrase(text: string, meaning: string) {
    setPhrases([{ id: crypto.randomUUID(), text, meaning }, ...phrases])
  }

  return (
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
  )
}

export default App
