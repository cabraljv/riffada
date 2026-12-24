import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { chordOffsets, FLATS, mod12, pitch, SCALES, SHARPS, type ChordTail, type ScaleId } from '../../music/scales'
import type { Clip, Showcase, Question, Rng } from './types'

/** A draw with a seed, so the tests can repeat it. */
export const rng = (seed: number): Rng => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296
}
export const int = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1))
export const pick = <T,>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]
export const shuffle = <T,>(r: Rng, xs: readonly T[]): T[] => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
/** Multiple choice with the right answer and believable wrong ones, without repeats. */
export const choice = (r: Rng, question: string, answer: string, wrong: string[], explain: string, listen?: Clip, step?: number): Question => {
  const options = shuffle(r, [answer, ...shuffle(r, [...new Set(wrong)].filter((x) => x !== answer)).slice(0, 3)])
  return { t: 'choice', question, options, answer: options.indexOf(answer), explain, ...(listen ? { listen } : {}), ...(step ? { step } : {}) }
}
export const both = (p: number) => (SHARPS[p] === FLATS[p] ? SHARPS[p] : t.music.eitherName(SHARPS[p], FLATS[p]))
export const run = (root: number, id: ScaleId): Clip => {
  let m = root
  return [[m], ...SCALES[id].steps.map((s) => [(m += s)])]
}
export const KEYS = ['C', 'G', 'D', 'A', 'E', 'F', 'B♭', 'E♭']

/** The names are `t.music.noteValues[id].one` and `.many`. */
export const NOTE_VALUES = [
  { id: 'whole', beats: 4 }, { id: 'half', beats: 2 }, { id: 'quarter', beats: 1 }, { id: 'eighth', beats: 0.5 }, { id: 'sixteenth', beats: 0.25 },
] as const
export const frac = (n: number) => ({ 0.25: '¼', 0.5: '½', 0.75: '¾', 1.5: '1½', 2.5: '2½', 3.5: '3½' })[n] ?? say.number(n, 3)

/** A close chord built on a note (midi). */
export const blockChord = (root: number, tail: ChordTail = '') => chordOffsets(tail).map((x) => root + x)
/** Equal notes with an accent on the first of each group: high is strong, low is weak. */
export const pulses = (groups: number[], laps = 1): Clip =>
  Array.from({ length: laps }, () => groups).flat().flatMap((n) => Array.from({ length: n }, (_, i) => [i ? 62 : 74]))
/** The chords of C major (0 is the I, 5 is the vi), with bass, in neighboring positions: one leads to the next without leaps. */
const CLOSE_VOICINGS: number[][] = [[48, 60, 64, 67], [50, 57, 62, 65], [52, 59, 64, 67], [53, 60, 65, 69], [55, 59, 62, 67], [57, 60, 64, 69]]
export const voiceLed = (degrees: number[], shift = 0): Clip => degrees.map((g) => CLOSE_VOICINGS[g].map((m) => m + shift))

/** Adds to the question the sound that illustrates the answer. */
export const withShowcase = (q: Question, showcase: Showcase | Clip): Question => ({ ...q, showcase: Array.isArray(showcase) ? { clip: showcase } : showcase })
/** A note from its name, near middle C. */
export const midiOf = (name: string) => 60 + pitch(name)
/** A root to play a scale upwards without getting too high. */
export const rootMidi = (name: string) => 48 + pitch(name) + (pitch(name) < 5 ? 12 : 0)
/** From hertz to a note, without rounding. */
export const hz = (f: number) => 69 + 12 * Math.log2(f / 440)

const CHORD_SYMBOL = /^([A-G][♯♭]*)([^/]*)(?:\/([A-G][♯♭]*))?$/
/** The notes of a chord symbol: a low bass and the close chord near middle C. "G/B" puts the B at the bottom. */
export const chordClip = (name: string): number[] => {
  const [, tonic, tail, bass] = CHORD_SYMBOL.exec(name)!
  const lowPitch = (p: number) => 40 + mod12(p - 4)
  const p = pitch(tonic)
  // Between G and F sharp: the chords stay in the same region and one leads to the next.
  return [lowPitch(bass ? pitch(bass) : p), ...blockChord(55 + mod12(p - 7), tail as ChordTail)]
}
export const chordClips = (names: string[], o: Omit<Showcase, 'clip'> = {}): Showcase => ({ clip: names.map(chordClip), names, step: 0.75, ...o })
/** Note values played in a row, in slices of a sixteenth note. */
export const rhythmClip = (beats: number[], notes?: number[]): Clip => beats.flatMap((b, i) => [[notes?.[i] ?? 69], ...Array.from({ length: Math.round(b * 4) - 1 }, () => [])])
/** `n` equal clicks, with the first of each group higher. */
export const clickClip = (n: number, group = 4): Clip => Array.from({ length: n }, (_, i) => [i % group ? 69 : 76])
