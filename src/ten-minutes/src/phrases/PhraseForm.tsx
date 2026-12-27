import { useState, type SubmitEvent } from 'react'

type Props = {
  onSave: (text: string, meaning: string) => void
}

function PhraseForm({ onSave }: Props) {
  const [text, setText] = useState('')
  const [meaning, setMeaning] = useState('')

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    onSave(text.trim(), meaning.trim())
    setText('')
    setMeaning('')
  }

  return (
    <form className="phrase-form" onSubmit={handleSubmit}>
      <label htmlFor="phrase-text">Phrase</label>
      <input id="phrase-text" value={text} onChange={(event) => setText(event.target.value)} />
      <label htmlFor="phrase-meaning">Meaning</label>
      <input id="phrase-meaning" value={meaning} onChange={(event) => setMeaning(event.target.value)} />
      <button type="submit">Save</button>
    </form>
  )
}

export default PhraseForm
