import type { Note } from '../music/chart'
import { chordTones, parseChordName } from '../music/theory'
import { ChordEar } from './chord-ear'
import { snapshot } from './detect'
import { deslize, type Deslize } from './parcial'

type Quadro = { samples: Float32Array; rate: number; onset: boolean; at: number }
/** `valeu`: o acorde pedido soou de verdade, mesmo com uma corda falhando. */
export type Batida = { certa: true; deslize: Deslize | null; valeu: boolean } | { certa: false; soou: string }

const tons = (nome: string) => chordTones(parseChordName(nome)!)
const incompleto = (soou: string, pedido: string) => tons(soou).every((t) => tons(pedido).includes(t))

/** Ouve um acorde por batida: primeiro se é o pedido, depois qual corda falhou. */
export class OuvidoDeAcorde {
  private ear = new ChordEar()
  private antes: Float32Array | null = null
  private bateu = 0
  private certa = false
  private inteiro = false

  reset() {
    this.ear.reset()
    this.certa = false
  }

  ouve(f: Quadro, nome: string, notas: Pick<Note, 'string' | 'fret'>[], outros: string[]): Batida | null {
    if (f.onset) {
      this.antes = snapshot(f.samples.subarray(0, f.samples.length - Math.round(f.rate * 0.028)))
      this.bateu = f.at
      this.certa = this.inteiro = false
    }
    const r = this.ear.feed(f, nome, outros)
    if (r?.ok) this.certa = this.inteiro = true
    // Faltando uma corda o Em vira E5: não é outro acorde, é este incompleto. Dizer qual corda falhou ajuda mais.
    else if (r && incompleto(r.nome, nome)) this.certa = true
    else if (r) return { certa: false, soou: r.nome }
    // Só depois que a janela tem apenas o som desta batida dá para olhar corda por corda.
    if (!this.certa || !this.antes || f.at - this.bateu < f.samples.length / f.rate + 0.015) return null
    this.certa = false
    const d = deslize(notas, this.antes, snapshot(f.samples), f.rate)
    return { certa: true, deslize: d, valeu: this.inteiro || !d }
  }
}
