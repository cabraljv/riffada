import { voicingFor } from './chords'

/** Quantas vezes cada acorde precisa soar antes de a música abrir. */
export const VEZES = 2
export type Feitos = Record<string, number>

/** Acordes da música que dá para mostrar numa carta, na ordem em que aparecem. */
export const paraAquecer = (acordes: string[]) => [...new Set(acordes)].filter((c) => voicingFor(c))
export const faltam = (acordes: string[], feitos: Feitos) => acordes.filter((c) => (feitos[c] ?? 0) < VEZES)
/** O próximo que falta, seguindo a ordem da música e dando a volta no fim. */
export function seguinte(acordes: string[], feitos: Feitos, atual: string): string | null {
  const i = acordes.indexOf(atual)
  return faltam([...acordes.slice(i + 1), ...acordes.slice(0, i + 1)], feitos)[0] ?? null
}
