import { TUNING } from './theory'

export type Posicao = { string: number; fret: number }

/**
 * Onde a pessoa provavelmente tocou, sabendo só a nota. A mesma nota existe em várias cordas: vale a mais perto do que
 * foi pedido, porque o engano comum é a corda do lado ou a casa vizinha. `exata` diz se a oitava é de confiança.
 */
export function posicaoProvavel(midi: number, pedida: Posicao, exata = false): Posicao | null {
  let melhor: Posicao | null = null
  let menor = Infinity
  TUNING.forEach((solta, string) => {
    for (let fret = 0; fret <= 15; fret++) {
      if ((string === pedida.string && fret === pedida.fret) || (solta + fret - midi) % 12) continue
      if (exata && solta + fret !== midi) continue
      const casas = Math.abs(fret - pedida.fret)
      // Corda solta é o engano mais fácil: basta a palheta escapar.
      const custo = Math.abs(string - pedida.string) + (fret === 0 ? Math.min(casas, 0.4) : casas)
      if (custo < menor) {
        menor = custo
        melhor = { string, fret }
      }
    }
  })
  return melhor
}
