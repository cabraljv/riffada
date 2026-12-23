import { create } from 'zustand'
import type { StateStorage } from 'zustand/middleware'

/** The browser refused to write: what is in memory is newer than what is stored. */
export const useStorageStatus = create(() => ({ failed: false }))

let freeSpace = () => {}
/** Whoever stores things that can be made again offers to free space before the progress runs out of room. */
export const onOutOfSpace = (f: () => void) => {
  freeSpace = f
}

const attempt = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
    return true
  } catch {
    return false
  }
}

/** A localStorage that does not blow up on someone in the middle of practice. */
export const safeStorage: StateStorage = {
  getItem: (k) => localStorage.getItem(k),
  removeItem: (k) => localStorage.removeItem(k),
  setItem: (k, v) => {
    let ok = attempt(k, v)
    if (!ok) {
      freeSpace()
      ok = attempt(k, v)
    }
    if (useStorageStatus.getState().failed === ok) useStorageStatus.setState({ failed: !ok })
  },
}
