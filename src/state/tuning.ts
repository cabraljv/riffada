import { create } from 'zustand'
import { sameTuning, type Tuning, type Checked } from '../music/tuning'
import { TUNING_KEY } from './keys'

/** Fica fora do progresso de propósito: quem está afinada é a guitarra perto deste aparelho, e isso não se sincroniza. */
function read(): Checked | null {
  try {
    const c = JSON.parse(localStorage.getItem(TUNING_KEY) ?? 'null') as Checked | null
    return c && typeof c.at === 'number' && Array.isArray(c.strings) && c.strings.length === 6 ? c : null
  } catch {
    return null
  }
}

export const useTuningCheck = create<{ checked: Checked | null }>(() => ({ checked: read() }))

export function recordTuned(strings: Tuning) {
  const checked = { at: Date.now(), strings: [...strings] }
  useTuningCheck.setState({ checked })
  try {
    localStorage.setItem(TUNING_KEY, JSON.stringify(checked))
  } catch {
    // Sem espaço, vale até fechar a página.
  }
}

/** Da última vez a guitarra estava em outra afinação: é para afinar de novo, não só conferir. */
export const differentTuning = (c: Checked | null, strings: Tuning) => !!c && !sameTuning(c.strings, strings)
