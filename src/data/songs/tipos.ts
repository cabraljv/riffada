import type { Chart } from '../../music/chart'

export type Song = {
  id: string
  titulo: string
  artista: string
  tipo: 'riff' | 'acordes'
  /** 1: poucos acordes abertos ou melodia na ponta do braço. 2: pestana, muitas trocas ou mais agilidade. 3: rápida. */
  nivel: 1 | 2 | 3
  /** Música de autor protegido só entra como sequência de acordes simplificada, nunca como `riff`. */
  dominio: 'publico' | 'comercial'
  sobre: string
  /** Só a sequência de acordes, simplificada. */
  loop?: boolean
  chart: Chart
}
