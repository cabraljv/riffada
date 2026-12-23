import { posicaoProvavel, type Posicao } from '../music/braco'
import { TUNING } from '../music/theory'
import { oQueSoou } from './afinador'
import { NoteEar } from './detect'

/** `onde` é o lugar mais provável do engano no braço; null quando acertou ou quando a nota não cabe nele. */
export type Ouvida = { ok: boolean; midi: number; onde: Posicao | null }
type Quadro = Parameters<NoteEar['feed']>[0]

/**
 * Ouve uma corda de cada vez, para as lições em que achar a corda certa é o que se aprende. O nome da nota não basta: a
 * 3ª solta também é G, e a 6ª e a 1ª são as duas Mi. Com o som claro, a oitava diz qual delas soou.
 */
export class OuvidoDeCorda {
  private ear = new NoteEar()

  /** null enquanto não há uma nota nova para julgar. */
  ouve(f: Quadro, pedida: Posicao): Ouvida | null {
    const alvo = TUNING[pedida.string] + pedida.fret
    const r = this.ear.feed(f, alvo)
    if (!r) return null
    const { midi, exata } = oQueSoou(f, r.midi)
    const ok = exata ? midi === alvo : r.ok
    return { ok, midi, onde: ok ? null : (posicaoProvavel(midi, pedida, exata) ?? posicaoProvavel(midi, pedida)) }
  }
}
