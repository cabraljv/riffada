import { chordOffsets, FLATS, mod12, pitch, SCALES, SHARPS, type ChordTail, type ScaleId } from '../../music/scales'
import type { Clip, Showcase, Question, Rng } from './types'

/** Sorteio com semente, para os testes poderem repetir. */
export const rng = (seed: number): Rng => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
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
/** Múltipla escolha com a resposta certa e distratores plausíveis, sem repetir. */
export const choice = (r: Rng, question: string, answer: string, wrong: string[], explain: string, listen?: Clip, step?: number): Question => {
  const options = shuffle(r, [answer, ...shuffle(r, [...new Set(wrong)].filter((x) => x !== answer)).slice(0, 3)])
  return { t: 'choice', question, options, answer: options.indexOf(answer), explain, ...(listen ? { listen } : {}), ...(step ? { step } : {}) }
}
export const both = (p: number) => (SHARPS[p] === FLATS[p] ? SHARPS[p] : `${SHARPS[p]} ou ${FLATS[p]}`)
/** Texto com contas em LaTeX entre cifrões. Cru, para a barra não precisar ser dobrada. */
export const tex = String.raw
export const plural = (n: number, first: string, more: string) => `${n} ${n === 1 ? first : more}`
export const run = (root: number, id: ScaleId): Clip => {
  let m = root
  return [[m], ...SCALES[id].steps.map((s) => [(m += s)])]
}
export const KEYS = ['C', 'G', 'D', 'A', 'E', 'F', 'B♭', 'E♭']

export const NOTE_VALUES = [
  { name: 'semibreve', beats: 4 }, { name: 'mínima', beats: 2 }, { name: 'semínima', beats: 1 }, { name: 'eighth', beats: 0.5 }, { name: 'semicolcheia', beats: 0.25 },
]
export const frac = (n: number) => ({ 0.25: '¼', 0.5: '½', 0.75: '¾', 1.5: '1½', 2.5: '2½', 3.5: '3½' })[n] ?? String(n).replace('.', ',')

/** Acorde fechado a partir de uma nota (midi). */
export const blockChord = (root: number, tail: ChordTail = '') => chordOffsets(tail).map((x) => root + x)
/** Notas iguais com acento na primeira de cada grupo: agudo é forte, grave é fraco. */
export const pulses = (groups: number[], laps = 1): Clip =>
  Array.from({ length: laps }, () => groups).flat().flatMap((n) => Array.from({ length: n }, (_, i) => [i ? 62 : 74]))
/** Os acordes de Dó maior (0 é o I, 5 é o vi), com baixo, em posições vizinhas: um leva ao outro sem saltos. */
const CLOSE_VOICINGS: number[][] = [[48, 60, 64, 67], [50, 57, 62, 65], [52, 59, 64, 67], [53, 60, 65, 69], [55, 59, 62, 67], [57, 60, 64, 69]]
export const voiceLed = (degrees: number[], shift = 0): Clip => degrees.map((g) => CLOSE_VOICINGS[g].map((m) => m + shift))

/** Junta à pergunta o som que ilustra a resposta. */
export const withShowcase = (q: Question, showcase: Showcase | Clip): Question => ({ ...q, showcase: Array.isArray(showcase) ? { clip: showcase } : showcase })
/** Uma nota a partir do nome, perto do Dó central. */
export const midiOf = (name: string) => 60 + pitch(name)
/** Tônica para tocar uma escala subindo sem ficar aguda demais. */
export const rootMidi = (name: string) => 48 + pitch(name) + (pitch(name) < 5 ? 12 : 0)
/** De hertz para nota, sem arredondar. */
export const hz = (f: number) => 69 + 12 * Math.log2(f / 440)

const CHORD_SYMBOL = /^([A-G][♯♭]*)([^/]*)(?:\/([A-G][♯♭]*))?$/
/** Notas de uma cifra: baixo grave e o acorde fechado perto do Dó central. "G/B" põe o Si embaixo. */
export const chordClip = (name: string): number[] => {
  const [, tonic, tail, bass] = CHORD_SYMBOL.exec(name)!
  const lowPitch = (p: number) => 40 + mod12(p - 4)
  const p = pitch(tonic)
  // Entre Sol e Fá sustenido: os acordes ficam na mesma região e um leva ao outro.
  return [lowPitch(bass ? pitch(bass) : p), ...blockChord(55 + mod12(p - 7), tail as ChordTail)]
}
export const chordClips = (names: string[], o: Omit<Showcase, 'clip'> = {}): Showcase => ({ clip: names.map(chordClip), names, step: 0.75, ...o })
/** Figuras tocadas em sequência, em fatias de semicolcheia. */
export const rhythmClip = (beats: number[], notes?: number[]): Clip => beats.flatMap((t, i) => [[notes?.[i] ?? 69], ...Array.from({ length: Math.round(t * 4) - 1 }, () => [])])
/** `n` batidas iguais, com a primeira de cada grupo mais aguda. */
export const clickClip = (n: number, group = 4): Clip => Array.from({ length: n }, (_, i) => [i % group ? 69 : 76])
