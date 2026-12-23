import { create } from 'zustand'
import type { StateStorage } from 'zustand/middleware'

/** O navegador recusou gravar: o que está na memória é mais novo que o que está guardado. */
export const useStorageStatus = create(() => ({ failed: false }))

let freeSpace = () => {}
/** Quem guarda coisas que dá para refazer se oferece para soltar espaço antes de o progresso ficar sem lugar. */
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

/** localStorage que não estoura na mão de quem está treinando. */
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
