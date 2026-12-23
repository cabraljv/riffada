import { NOTES, noteName, parseChordName, TUNING } from './theory'

/** Altura das seis cordas soltas, da 6ª à 1ª. */
export type Tuning = number[]
export const STANDARD: Tuning = TUNING

/** Quanto tempo uma conferência vale. Depois disso a corda já pode ter cedido. */
export const VALID_FOR = 30 * 60_000
export type Checked = { at: number; strings: Tuning }

export const sameTuning = (a: Tuning, b: Tuning) => a.length === b.length && a.every((m, i) => m === b[i])
/** Ainda dá para confiar: conferida há menos de 30 minutos e na afinação que a música pede. */
export const isFresh = (c: Checked | null, strings: Tuning, now = Date.now()) =>
  !!c && now - c.at >= 0 && now - c.at < VALID_FOR && sameTuning(c.strings, strings)

const offsets = (a: Tuning) => a.map((m, i) => m - TUNING[i])
/** Quanto a guitarra inteira subiu ou desceu: o desvio que a maioria das cordas tem. */
export function semitones(a: Tuning): number {
  const d = offsets(a)
  return d.reduce((best, x) => (d.filter((y) => y === x).length > d.filter((y) => y === best).length ? x : best), d[d.length - 1])
}
/** O que cada corda tem além disso. Só zeros quer dizer que os desenhos de acorde continuam valendo. */
export const leftover = (a: Tuning) => offsets(a).map((d) => d - semitones(a))

const SHIFT_NAMES: Record<number, string> = { [-1]: 'Meio tom abaixo', [-2]: 'Um tom abaixo', [-3]: 'Um tom e meio abaixo', [-4]: 'Dois tons abaixo', 1: 'Meio tom acima', 2: 'Um tom acima' }
export function tuningName(a: Tuning): string {
  const s = semitones(a)
  const rest = leftover(a)
  if (rest.every((x) => !x)) return s ? (SHIFT_NAMES[s] ?? a.map(noteName).join(' ')) : 'Afinação padrão em Mi'
  if (rest[0] === -2 && rest.slice(1).every((x) => !x)) return `Drop ${noteName(a[0])}`
  return a.map(noteName).join(' ')
}

const pitchClassOf = (name: string) => parseChordName(name[0].toUpperCase() + name.slice(1))?.root ?? NOTES.indexOf(name.toUpperCase())
/** A corda vai para a nota pedida mais perto: no máximo cinco semitons abaixo ou três acima, senão arrebenta. */
const nearest = (pc: number, string: number) => {
  const d = (((pc - TUNING[string] + 5) % 12) + 12) % 12 - 5
  return d <= 3 ? TUNING[string] + d : null
}

/** Lê o que vem depois de "Afinação:": seis notas, "Drop D" ou "meio tom abaixo". null quando não dá para entender. */
export function parseTuning(text: string): Tuning | null {
  const drop = /\bdrop\s*-?\s*([A-G][#b♯♭]?)/i.exec(text)
  if (drop) {
    const sixth = nearest(pitchClassOf(drop[1]), 0)
    return sixth === null ? null : TUNING.map((m, i) => (i ? m + sixth + 2 - TUNING[0] : sixth))
  }
  const shift = /(meio|1\/2|½|um|1|dois|2)\s*tom?(?:ns)?(\s*e\s*meio)?\s*(?:\S+\s+){0,2}?(abaixo|acima)/i.exec(text)
  if (shift) {
    const n = (/meio|1\/2|½/i.test(shift[1]) ? 1 : /dois|2/i.test(shift[1]) ? 4 : 2) + (shift[2] ? 1 : 0)
    return TUNING.map((m) => m + (/abaixo/i.test(shift[3]) ? -n : n))
  }
  if (/padr[ãa]o|standard/i.test(text)) return [...TUNING]
  const notes = text.match(/[A-G][#b♯♭]?|e(?![a-zà-ú])/g) ?? []
  // Sobrando letra, era uma frase e não uma lista de notas.
  if (notes.length !== 6 || /[a-zà-ú]/i.test(text.replace(/[A-G][#b♯♭]?|e(?![a-zà-ú])/g, ''))) return null
  const strings = notes.map((n, i) => nearest(pitchClassOf(n), i))
  return strings.every((m): m is number => m !== null) ? strings : null
}
