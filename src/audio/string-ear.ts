import { likelyPosition, type Position } from '../music/fretboard'
import { TUNING } from '../music/theory'
import { whatSounded } from './tuner-ear'
import { NoteEar } from './detect'

/** `onde` é o lugar mais provável do engano no braço; null quando acertou ou quando a nota não cabe nele. */
export type HeardNote = { ok: boolean; midi: number; where: Position | null }
type Frame = Parameters<NoteEar['feed']>[0]

/**
 * Ouve uma corda de cada vez, para as lições em que achar a corda certa é o que se aprende. O nome da nota não basta: a
 * 3ª solta também é G, e a 6ª e a 1ª são as duas Mi. Com o som claro, a oitava diz qual delas soou.
 */
export class StringEar {
  private ear = new NoteEar()

  /** null enquanto não há uma nota nova para julgar. */
  hear(f: Frame, wanted: Position): HeardNote | null {
    const target = TUNING[wanted.string] + wanted.fret
    const r = this.ear.feed(f, target)
    if (!r) return null
    const { midi, exact } = whatSounded(f, r.midi)
    const ok = exact ? midi === target : r.ok
    return { ok, midi, where: ok ? null : (likelyPosition(midi, wanted, exact) ?? likelyPosition(midi, wanted)) }
  }
}
