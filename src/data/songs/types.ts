import type { Chart } from '../../music/chart'

export type Song = {
  id: string
  title: string
  artist: string
  type: 'riff' | 'chords'
  /** 1: poucos acordes abertos ou melodia na ponta do braço. 2: pestana, muitas trocas ou mais agilidade. 3: rápida. */
  level: 1 | 2 | 3
  /** Música de autor protegido só entra como sequência de acordes simplificada, nunca como `riff`. */
  rights: 'public' | 'commercial'
  about: string
  /** Só a sequência de acordes, simplificada. */
  loop?: boolean
  chart: Chart
}
