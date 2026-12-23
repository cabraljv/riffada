import { parseSheet } from '../../src/music/cifra'
import type { Chart } from '../../src/music/chart'
import { trechosDe, type Trecho } from '../../src/music/gravada'
import type { Cifra } from './alinhar'

/** Música pronta: durações exatas, e a sequência dá a volta. */
export const deChart = (c: Chart): Cifra => ({ trechos: trechosDe(c), duracao: 'exata', repete: true, bpm: c.bpm })

/** Cifra colada: vale a ordem dos acordes; quanto dura cada um, o áudio diz. */
export function deTexto(texto: string, tempos = 4, bpm?: number): Cifra {
  const trechos: Trecho[] = []
  let inicio: Trecho['inicio'] = 'secao'
  for (const l of parseSheet(texto).lines) {
    if (l.kind === 'secao') inicio = 'secao'
    if (l.kind !== 'letra') continue
    for (const a of l.chords) {
      trechos.push({ acorde: a.name, tempos, ...(inicio ? { inicio } : {}) })
      inicio = undefined
    }
    inicio ??= 'compasso'
  }
  return { trechos, duracao: 'aproximada', repete: false, bpm }
}
