import { TUNING } from './theory'

export type Position = { string: number; fret: number }

/**
 * Onde a pessoa provavelmente tocou, sabendo só a nota. A mesma nota existe em várias cordas: vale a mais perto do que
 * foi pedido, porque o engano comum é a corda do lado ou a casa vizinha. `exata` diz se a oitava é de confiança.
 */
export function likelyPosition(midi: number, wanted: Position, exact = false): Position | null {
  let best: Position | null = null
  let minor = Infinity
  TUNING.forEach((open, string) => {
    for (let fret = 0; fret <= 15; fret++) {
      if ((string === wanted.string && fret === wanted.fret) || (open + fret - midi) % 12) continue
      if (exact && open + fret !== midi) continue
      const distance = Math.abs(fret - wanted.fret)
      // Corda solta é o engano mais fácil: basta a palheta escapar.
      const cost = Math.abs(string - wanted.string) + (fret === 0 ? Math.min(distance, 0.4) : distance)
      if (cost < minor) {
        minor = cost
        best = { string, fret }
      }
    }
  })
  return best
}
