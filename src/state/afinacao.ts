import { create } from 'zustand'
import { mesma, type Afinacao, type Conferida } from '../music/afinacao'
import { AFINACAO } from './chaves'

/** Fica fora do progresso de propósito: quem está afinada é a guitarra perto deste aparelho, e isso não se sincroniza. */
function le(): Conferida | null {
  try {
    const c = JSON.parse(localStorage.getItem(AFINACAO) ?? 'null') as Conferida | null
    return c && typeof c.em === 'number' && Array.isArray(c.cordas) && c.cordas.length === 6 ? c : null
  } catch {
    return null
  }
}

export const useAfinacao = create<{ conferida: Conferida | null }>(() => ({ conferida: le() }))

export function anotaAfinada(cordas: Afinacao) {
  const conferida = { em: Date.now(), cordas: [...cordas] }
  useAfinacao.setState({ conferida })
  try {
    localStorage.setItem(AFINACAO, JSON.stringify(conferida))
  } catch {
    // Sem espaço, vale até fechar a página.
  }
}

/** Da última vez a guitarra estava em outra afinação: é para afinar de novo, não só conferir. */
export const outraAfinacao = (c: Conferida | null, cordas: Afinacao) => !!c && !mesma(c.cordas, cordas)
