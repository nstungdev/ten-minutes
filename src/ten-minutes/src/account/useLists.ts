import { useEffect, useRef, useState } from 'react'
import { loadPhrases, updatePhrases, type Kind, type Phrase } from '../phrases/phraseStorage.ts'
import { loadEntries, sendChange, type Change, type Lists } from './accountStorage.ts'

// The lists of the signed-in user, and the changes that have not reached the account yet, oldest first.
type Session = { lists: Lists; unsent: Change[]; sending: boolean }

// Whether the changes have reached the account.
export type Saving = 'saved' | 'sending' | 'failed' | 'retrying'

function loadBrowserLists(): Lists {
  return { phrase: loadPhrases('phrase'), word: loadPhrases('word') }
}

// The entries of this browser whose text is not in the account's list, ignoring letter case.
function findMissing(inBrowser: Phrase[], inAccount: Phrase[]) {
  const known = new Set(inAccount.map((phrase) => phrase.text.toLowerCase()))
  return inBrowser.filter((phrase) => !known.has(phrase.text.toLowerCase()))
}

// Gives the lists in the account when signed in, and the ones in this browser when signed out. Those are only shown without Supabase.
export function useLists(user: string | null | undefined) {
  const [browserLists, setBrowserLists] = useState(loadBrowserLists)
  const [accountLists, setAccountLists] = useState<Lists | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [loadCount, setLoadCount] = useState(0)
  const [saving, setSaving] = useState<Saving>('saved')
  const [copying, setCopying] = useState<'no' | 'reading' | 'failed'>('no')
  const session = useRef<Session>(null)

  useEffect(() => {
    if (!user) return
    let active = true
    // Another tab may have changed the lists of this browser.
    const readBrowser = () => setBrowserLists(loadBrowserLists())
    window.addEventListener('storage', readBrowser)
    loadEntries().then(
      (lists) => {
        if (!active) return
        session.current = { lists, unsent: [], sending: false }
        setAccountLists(lists)
        readBrowser()
      },
      () => { if (active) setLoadFailed(true) },
    )

    // An iPhone often keeps the app in memory, so going back to it does not load it again.
    async function refresh() {
      const current = session.current
      if (document.hidden || !current || current.unsent.length > 0) return
      const before = current.lists
      const lists = await loadEntries().catch(() => null)
      // A change made in the meantime may be missing from the reply.
      if (!lists || session.current !== current || current.lists !== before) return
      current.lists = lists
      setAccountLists(lists)
    }
    document.addEventListener('visibilitychange', refresh)

    return () => {
      active = false
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('storage', readBrowser)
      session.current = null
      setAccountLists(null)
      setLoadFailed(false)
      setSaving('saved')
      setCopying('no')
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
    if (session.current === current) setSaving(failed ? 'failed' : 'saved')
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
      // An error stays visible until everything is sent.
      setSaving((state) => (state === 'saved' ? 'sending' : state))
      void send(current)
      return true
    }
    const changed = updatePhrases(change, kind)
    if (changed) setBrowserLists((lists) => ({ ...lists, [kind]: changed }))
    return changed !== null
  }

  // Reads both sides again first, because another device or tab may have changed them.
  async function copyToAccount() {
    const current = session.current
    if (!current) return
    const before = current.lists
    setCopying('reading')
    try {
      const inAccount = await loadEntries()
      const inBrowser = loadBrowserLists()
      if (session.current !== current) return
      setBrowserLists(inBrowser)
      // Otherwise, keep a change that was made in the meantime.
      if (current.lists === before) current.lists = inAccount
      for (const kind of ['phrase', 'word'] as const) {
        const missing = findMissing(inBrowser[kind], inAccount[kind])
        // Each copy gets its own id, because another user may copy from this browser too.
        updateList((stored) => [
          ...findMissing(missing, stored).map((phrase) => ({ ...phrase, id: crypto.randomUUID() })),
          ...stored,
        ], kind)
      }
      setCopying('no')
    } catch {
      if (session.current === current) setCopying('failed')
    }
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
    browserLists,
    // Null when there is no account to copy to.
    missing: user && accountLists && {
      phrase: findMissing(browserLists.phrase, accountLists.phrase),
      word: findMissing(browserLists.word, accountLists.word),
    },
    copying,
    copyToAccount,
  }
}
