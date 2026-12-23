import { voicingFor } from './chords'

/** Quantas vezes cada acorde precisa soar antes de a música abrir. */
export const TIMES = 2
export type ChordCounts = Record<string, number>

/** Acordes da música que dá para mostrar numa carta, na ordem em que aparecem. */
export const toWarmUp = (chords: string[]) => [...new Set(chords)].filter((c) => voicingFor(c))
export const remaining = (chords: string[], done: ChordCounts) => chords.filter((c) => (done[c] ?? 0) < TIMES)
/** O próximo que falta, seguindo a ordem da música e dando a volta no fim. */
export function nextChord(chords: string[], done: ChordCounts, current: string): string | null {
  const i = chords.indexOf(current)
  return remaining([...chords.slice(i + 1), ...chords.slice(0, i + 1)], done)[0] ?? null
}
