import type { Note } from '../music/chart'
import { chordTones, parseChordName } from '../music/theory'
import { ChordEar } from './chord-ear'
import { snapshot } from './detect'
import { slip, type Slip } from './slip'

type Frame = { samples: Float32Array; rate: number; onset: boolean; at: number }
/** `valeu`: o acorde pedido soou de verdade, mesmo com uma corda falhando. */
export type Column = { right: true; slip: Slip | null; counted: boolean } | { right: false; heardAs: string }

const tonesOf = (name: string) => chordTones(parseChordName(name)!)
const isIncomplete = (heardAs: string, wanted: string) => tonesOf(heardAs).every((t) => tonesOf(wanted).includes(t))

/** Ouve um acorde por batida: primeiro se é o pedido, depois qual corda falhou. */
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

  hear(f: Frame, name: string, notes: Pick<Note, 'string' | 'fret'>[], others: string[]): Column | null {
    if (f.onset) {
      this.before = snapshot(f.samples.subarray(0, f.samples.length - Math.round(f.rate * 0.028)))
      this.struckAt = f.at
      this.right = this.whole = false
    }
    const r = this.ear.feed(f, name, others)
    if (r?.ok) this.right = this.whole = true
    // Faltando uma corda o Em vira E5: não é outro acorde, é este incompleto. Dizer qual corda falhou ajuda mais.
    else if (r && isIncomplete(r.name, name)) this.right = true
    else if (r) return { right: false, heardAs: r.name }
    // Só depois que a janela tem apenas o som desta batida dá para olhar corda por corda.
    if (!this.right || !this.before || f.at - this.struckAt < f.samples.length / f.rate + 0.015) return null
    this.right = false
    const d = slip(notes, this.before, snapshot(f.samples), f.rate)
    return { right: true, slip: d, counted: this.whole || !d }
  }
}
