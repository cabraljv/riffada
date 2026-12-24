import type { Note } from '../music/chart'
import { chordTones, parseChordName } from '../music/theory'
import { ChordEar } from './chord-ear'
import { snapshot } from './detect'
import { slip, type Slip } from './slip'

type Frame = { samples: Float32Array; rate: number; onset: boolean; at: number }
/** `counted`: the chord asked for really sounded, even with a string failing. */
export type HeardStrum = { right: true; slip: Slip | null; counted: boolean } | { right: false; heardAs: string }

const tonesOf = (name: string) => chordTones(parseChordName(name)!)
const isIncomplete = (heardAs: string, wanted: string) => tonesOf(heardAs).every((t) => tonesOf(wanted).includes(t))

/** Listens to one chord per strum: first whether it is the one asked for, then which string failed. */
export class StrumEar {
  private ear = new ChordEar()
  private before: Float32Array | null = null
  private struckAt = 0
  private right = false
  private whole = false

  reset() {
    this.ear.reset()
    this.right = false
  }

  hear(f: Frame, name: string, notes: Pick<Note, 'string' | 'fret'>[], others: string[]): HeardStrum | null {
    if (f.onset) {
      this.before = snapshot(f.samples.subarray(0, f.samples.length - Math.round(f.rate * 0.028)))
      this.struckAt = f.at
      this.right = this.whole = false
    }
    const r = this.ear.feed(f, name, others)
    if (r?.ok) this.right = this.whole = true
    // With a string missing, Em turns into E5: it is not another chord, it is this one, incomplete. Telling which
    // string failed helps more.
    else if (r && isIncomplete(r.name, name)) this.right = true
    else if (r) return { right: false, heardAs: r.name }
    // Only once the window holds nothing but the sound of this strum can each string be looked at.
    if (!this.right || !this.before || f.at - this.struckAt < f.samples.length / f.rate + 0.015) return null
    this.right = false
    const d = slip(notes, this.before, snapshot(f.samples), f.rate)
    return { right: true, slip: d, counted: this.whole || !d }
  }
}
