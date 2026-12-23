import type { Tone } from '../tipos/som'
import type { Drums } from './chart'

/*
 * Trechos curtos para ouvir, como os da teoria: aqui só a descrição. Quem transforma em som é audio/teoria-sons.ts.
 */

export type Voz = 'piano' | Tone
export type Faixa = {
  nome: string
  clip: number[][]
  /** Duração de cada grupo, em segundos. */
  passo?: number
  /** Sem voz, sai no timbre que a pessoa escolheu. */
  voz?: Voz
  /** Nome de cada grupo, para mostrar embaixo. */
  nomes?: string[]
  /** Palheta abafada em tudo, menos nos grupos com mais de uma nota. */
  abafa?: boolean
  bateria?: Drums
  /** Segundos por tempo da bateria. Sem isso, um grupo é um tempo. */
  tempo?: number
  gira?: boolean
}
/** Baixo, guitarra e bateria por baixo de uma sequência de acordes. */
export type Banda = { estilo?: Drums; tom?: Tone; tempo?: number; tempos?: number; gira?: boolean }
