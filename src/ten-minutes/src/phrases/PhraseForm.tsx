import { useState, type SubmitEvent } from 'react'

type Props = {
  onSave: (text: string, meaning: string) => void
}

function PhraseForm({ onSave }: Props) {
  const [text, setText] = useState('')
  const [meaning, setMeaning] = useState('')
  const [textError, setTextError] = useState('')
  const [meaningError, setMeaningError] = useState('')

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    const newText = text.trim()
    const newMeaning = meaning.trim()
    setTextError(newText ? '' : 'Enter a phrase.')
    setMeaningError(newMeaning ? '' : 'Enter a meaning.')
    if (!newText || !newMeaning) return

    onSave(newText, newMeaning)
    setText('')
    setMeaning('')
  }

  return (
    <form className="phrase-form" onSubmit={handleSubmit}>
      <label htmlFor="phrase-text">Phrase</label>
      <input
        id="phrase-text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-describedby="phrase-text-error"
      />
      {textError && <p id="phrase-text-error" role="alert">{textError}</p>}
      <label htmlFor="phrase-meaning">Meaning</label>
      <input
        id="phrase-meaning"
        value={meaning}
        onChange={(event) => setMeaning(event.target.value)}
        aria-describedby="phrase-meaning-error"
      />
      {meaningError && <p id="phrase-meaning-error" role="alert">{meaningError}</p>}
      <button type="submit">Save</button>
    </form>
  )
}

export default PhraseForm
