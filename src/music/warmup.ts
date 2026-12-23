import { voicingFor } from './chords'

/** How many times each chord has to sound before the song opens. */
export const TIMES = 2
export type ChordCounts = Record<string, number>

/** Chords of the song that can be shown on a card, in the order they appear. */
export const toWarmUp = (chords: string[]) => [...new Set(chords)].filter((c) => voicingFor(c))
export const remaining = (chords: string[], done: ChordCounts) => chords.filter((c) => (done[c] ?? 0) < TIMES)
/** The next one still missing, following the order of the song and going around at the end. */
export function nextChord(chords: string[], done: ChordCounts, current: string): string | null {
  const i = chords.indexOf(current)
  return remaining([...chords.slice(i + 1), ...chords.slice(0, i + 1)], done)[0] ?? null
}
