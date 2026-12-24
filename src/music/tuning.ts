import { NOTES, parseChordName, TUNING } from './theory'

/** Pitch of the six open strings, from the 6th to the 1st. */
export type Tuning = number[]
export const STANDARD: Tuning = TUNING

/** How long a check is good for. After that the string may already have slipped. */
export const VALID_FOR = 30 * 60_000
export type Checked = { at: number; strings: Tuning }

export const sameTuning = (a: Tuning, b: Tuning) => a.length === b.length && a.every((m, i) => m === b[i])
/** Still trustworthy: checked less than 30 minutes ago and in the tuning the song asks for. */
export const isFresh = (c: Checked | null, strings: Tuning, now = Date.now()) =>
  !!c && now - c.at >= 0 && now - c.at < VALID_FOR && sameTuning(c.strings, strings)

const offsets = (a: Tuning) => a.map((m, i) => m - TUNING[i])
/** How far the whole guitar went up or down: the offset most strings share. */
export function semitones(a: Tuning): number {
  const d = offsets(a)
  return d.reduce((best, x) => (d.filter((y) => y === x).length > d.filter((y) => y === best).length ? x : best), d[d.length - 1])
}
/** What each string has beyond that. All zeros means the chord shapes still work. */
export const leftover = (a: Tuning) => offsets(a).map((d) => d - semitones(a))

/** What kind of tuning this is: the whole guitar up or down, a drop, or something else. */
export type TuningKind = { t: 'even'; shift: number } | { t: 'drop' } | { t: 'other' }
export function tuningOf(a: Tuning): TuningKind {
  const rest = leftover(a)
  if (rest.every((x) => !x)) return { t: 'even', shift: semitones(a) }
  return rest[0] === -2 && rest.slice(1).every((x) => !x) ? { t: 'drop' } : { t: 'other' }
}

const pitchClassOf = (name: string) => parseChordName(name[0].toUpperCase() + name.slice(1))?.root ?? NOTES.indexOf(name.toUpperCase())
/** The string goes to the closest note with that name: at most five semitones down or three up, otherwise it snaps. */
const nearest = (pc: number, string: number) => {
  const d = (((pc - TUNING[string] + 5) % 12) + 12) % 12 - 5
  return d <= 3 ? TUNING[string] + d : null
}

/**
 * Reads what comes after "Afinação:" or "Tuning:": six notes, "Drop D", "standard" or "meio tom abaixo". The words for
 * half and whole steps are only read in Portuguese, as Brazilian sheets write them. null when it makes no sense.
 */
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
  // With letters left over, it was a sentence and not a list of notes.
  if (notes.length !== 6 || /[a-zà-ú]/i.test(text.replace(/[A-G][#b♯♭]?|e(?![a-zà-ú])/g, ''))) return null
  const strings = notes.map((n, i) => nearest(pitchClassOf(n), i))
  return strings.every((m): m is number => m !== null) ? strings : null
}
