import { create } from 'zustand'
import type { StateStorage } from 'zustand/middleware'

/** O navegador recusou gravar: o que está na memória é mais novo que o que está guardado. */
export const useGravacao = create(() => ({ falhou: false }))

let liberar = () => {}
/** Quem guarda coisas que dá para refazer se oferece para soltar espaço antes de o progresso ficar sem lugar. */
export const aoFaltarEspaco = (f: () => void) => {
  liberar = f
}

const tenta = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
    return true
  } catch {
    return false
  }
}

/** localStorage que não estoura na mão de quem está treinando. */
export const cofre: StateStorage = {
  getItem: (k) => localStorage.getItem(k),
  removeItem: (k) => localStorage.removeItem(k),
  setItem: (k, v) => {
    let ok = tenta(k, v)
    if (!ok) {
      liberar()
      ok = tenta(k, v)
    }
    if (useGravacao.getState().falhou === ok) useGravacao.setState({ falhou: !ok })
  },
}
