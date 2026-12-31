import { useEffect, useRef, useState } from 'react'
import { loadPhrases, updatePhrases, type Kind, type Phrase } from '../phrases/phraseStorage.ts'
import { loadEntries, sendChange, type Change, type Lists } from './accountStorage.ts'

// The lists of the signed-in user, and the changes that have not reached the account yet, oldest first.
type Session = { lists: Lists; unsent: Change[]; sending: boolean }

// Gives the lists in the account when signed in, and the ones in this browser when signed out.
export function useLists(user: string | null | undefined) {
  const [browserLists, setBrowserLists] = useState<Lists>(() => ({ phrase: loadPhrases('phrase'), word: loadPhrases('word') }))
  const [accountLists, setAccountLists] = useState<Lists | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [loadCount, setLoadCount] = useState(0)
  const [saving, setSaving] = useState<'fine' | 'failed' | 'retrying'>('fine')
  const session = useRef<Session>(null)

  useEffect(() => {
    if (!user) return
    let active = true
    loadEntries().then(
      (lists) => {
        if (!active) return
        session.current = { lists, unsent: [], sending: false }
        setAccountLists(lists)
      },
      () => { if (active) setLoadFailed(true) },
    )
    return () => {
      active = false
      session.current = null
      setAccountLists(null)
      setLoadFailed(false)
      setSaving('fine')
    }
  }, [user, loadCount])

  // Sends one change at a time, because a later one can depend on an earlier one.
  async function send(current: Session) {
    if (current.sending) return
    current.sending = true
    let failed = false
    // Stops after signing out, so that nothing is sent to the account of the next user.
    while (!failed && current.unsent.length > 0 && session.current === current) {
      try {
        await sendChange(current.unsent[0])
        current.unsent.shift()
      } catch {
        failed = true
      }
    }
    current.sending = false
    if (session.current === current) setSaving(failed ? 'failed' : 'fine')
  }

  // Returns false when the browser refuses to store the change. In an account, the change shows before it is sent.
  function updateList(change: (stored: Phrase[]) => Phrase[], kind: Kind) {
    if (user) {
      const current = session.current
      if (!current) return false
      const before = current.lists[kind]
      const after = change(before)
      current.lists = { ...current.lists, [kind]: after }
      setAccountLists(current.lists)
      current.unsent.push({ kind, before, after })
      void send(current)
      return true
    }
    const changed = updatePhrases(change, kind)
    if (changed) setBrowserLists((lists) => ({ ...lists, [kind]: changed }))
    return changed !== null
  }

  function saveAgain() {
    if (!session.current) return
    setSaving('retrying')
    void send(session.current)
  }

  return {
    // Null while the account's lists, or who is signed in, are not known yet.
    lists: user === null ? browserLists : accountLists,
    loadFailed,
    loadAgain: () => setLoadCount((count) => count + 1),
    saving,
    saveAgain,
    updateList,
  }
}
