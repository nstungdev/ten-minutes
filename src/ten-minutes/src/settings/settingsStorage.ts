const STORAGE_KEY = 'ten-minutes.settings'
const DEFAULT_SESSION_SIZE = 20

export function isSessionSize(size: unknown): size is number {
  return Number.isInteger(size) && Number(size) >= 1 && Number(size) <= 100
}

// Settings are easy to enter again, so damaged ones are ignored.
export function loadSessionSize(): number {
  try {
    const { sessionSize } = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    return isSessionSize(sessionSize) ? sessionSize : DEFAULT_SESSION_SIZE
  } catch {
    return DEFAULT_SESSION_SIZE
  }
}

// Returns false when the browser refuses to store it.
export function saveSessionSize(sessionSize: number) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessionSize }))
    return true
  } catch {
    return false
  }
}
