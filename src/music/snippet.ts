import type { Tone } from '../types/sound'
import type { Drums } from './chart'

/*
 * Trechos curtos para ouvir, como os da teoria: aqui só a descrição. Quem transforma em som é audio/teoria-sons.ts.
 */

export type Voice = 'piano' | Tone
export type Track = {
  name: string
  clip: number[][]
  /** Duração de cada grupo, em segundos. */
  step?: number
  /** Sem voz, sai no timbre que a pessoa escolheu. */
  voice?: Voice
  /** Nome de cada grupo, para mostrar embaixo. */
  names?: string[]
  /** Palheta abafada em tudo, menos nos grupos com mais de uma nota. */
  muted?: boolean
  drums?: Drums
  /** Segundos por tempo da bateria. Sem isso, um grupo é um tempo. */
  beatLength?: number
  loops?: boolean
}
/** Baixo, guitarra e bateria por baixo de uma sequência de acordes. */
export type Band = { style?: Drums; tone?: Tone; beatLength?: number; beats?: number; loops?: boolean }
