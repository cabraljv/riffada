import { chordLabel, noteName, parseChordName, stringNumber, TUNING } from '../music/theory'
import { tuningOf, type Tuning } from '../music/tuning'
import type { FingerStep } from '../music/chords'
import type { Goal, Measure } from '../music/history'
import type { NamedTab } from '../music/sheet'
import { locale, t } from '.'

/*
 * What the music means, said in the language in use. The rules in src/music only give numbers and names in English
 * notation; the words live in the language files, and here the two meet.
 */

/** A chord name the way this language writes it: Fmaj7 or F7M. */
export const chord = (name: string) => chordLabel(name, t.music.notation)

export const spokenNote = (midi: number) => t.music.notes[((midi % 12) + 12) % 12]
/** "B♭" → "B flat". */
export const spokenLetter = (name: string) => t.music.letters[name[0]] + (/[♯#]/.test(name.slice(1)) ? ` ${t.music.sharp}` : /[♭b]/.test(name.slice(1)) ? ` ${t.music.flat}` : '')
export function spokenChord(name: string): string {
  const c = parseChordName(name)
  if (!c) return name
  const base = `${t.music.notes[c.root]} ${t.music.qualities[c.quality]}`
  return c.bass === null ? base : t.music.overBass(base, t.music.notes[c.bass])
}

/** "6th string", from the index 0 (low E) to 5. */
export const string = (index: number) => t.music.string(stringNumber(index))
/** "low E" only exists in standard tuning; outside it the name of the note is what counts. */
export const openStringName = (strings: Tuning, i: number) => (strings[i] === TUNING[i] ? t.music.openStrings[i] : spokenNote(strings[i]))

export const finger = ({ finger: f, strings, fret, barre }: FingerStep) =>
  barre ? t.music.fingerBarre(f, fret, stringNumber(barre[0]), stringNumber(barre[1])) : t.music.fingerOn(f, strings.map(stringNumber), fret)

export function tuningName(a: Tuning): string {
  const x = tuningOf(a)
  if (x.t === 'drop') return t.music.tunings.drop(noteName(a[0]))
  if (x.t === 'even' && !x.shift) return t.music.tunings.standard
  return (x.t === 'even' && t.music.tunings.shifted[x.shift]) || a.map(noteName).join(' ')
}

export const number = (n: number, digits = 0) => n.toLocaleString(locale, { maximumFractionDigits: digits })

/** "85 bpm", "90%", "18 per minute". */
export const measured = (v: number, unit: Measure['unit']) => (unit === 'bpm' ? `${v} bpm` : unit === 'pct' ? `${v}%` : t.practice.perMinute(v))
/** What to go after next, in one sentence. */
export const goal = (g: Goal) => t.practice.goals[g.t](g as never, (v) => measured(v, g.unit))

/** A tab from the pasted sheet, which may have no title. */
export const tab = (x: Pick<NamedTab, 'name' | 'n'>) => `${x.name || t.music.untitledTab}${x.n > 1 ? ` ${x.n}` : ''}`
