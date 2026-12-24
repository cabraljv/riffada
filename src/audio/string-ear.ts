import { likelyPosition, type Position } from '../music/fretboard'
import { TUNING } from '../music/theory'
import { whatSounded } from './tuner-ear'
import { NoteEar } from './detect'

/**
 * `where` is the most likely place of the slip on the neck; null when it was right or when the note does not fit there.
 */
export type HeardNote = { ok: boolean; midi: number; where: Position | null }
type Frame = Parameters<NoteEar['feed']>[0]

/**
 * Listens to one string at a time, for the lessons where finding the right string is what is being learned. The name of
 * the note is not enough: the open 3rd string is also a G, and the 6th and the 1st are both E. With a clear
 * sound, the octave tells which one it was.
 */
export class StringEar {
  private ear = new NoteEar()

  /** null while there is no new note to judge. */
  hear(f: Frame, wanted: Position): HeardNote | null {
    const target = TUNING[wanted.string] + wanted.fret
    const r = this.ear.feed(f, target)
    if (!r) return null
    const { midi, exact } = whatSounded(f, r.midi)
    const ok = exact ? midi === target : r.ok
    return { ok, midi, where: ok ? null : (likelyPosition(midi, wanted, exact) ?? likelyPosition(midi, wanted)) }
  }
}
