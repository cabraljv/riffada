import type { Verdict } from '../../../audio/judge'
import type { Chart, Stroke } from '../../../music/chart'
import type { RotuloAcorde } from '../../../tipos/pista'
import type { Brasa, Fogo } from './fogo'

export const V_COLOR: Record<Verdict, string> = { otimo: '#2cc5a5', bom: '#ffc629', erro: '#f0453a' }
/** Longe do verde, do amarelo e do vermelho, que dizem se a nota saiu certa. */
export const CORES_ACORDE = ['#6aa5ff', '#ff9a4d', '#c08bff', '#ff8fc4', '#7fd4f2', '#d9b08a', '#9da8ff', '#e6a3e8']
export const LANES = ['E', 'A', 'D', 'G', 'B', 'e']
export const TEXTO = '"Sofia Sans Variable", sans-serif'
export const TITULO = '"Grenze Gotisch Variable", serif'

/** Tudo que um quadro da pista precisa saber. */
export type Quadro = {
  g: CanvasRenderingContext2D
  W: number
  H: number
  /** Posição da música, em tempos. */
  beat: number
  /** Na contagem de entrada, o que vem antes da largada não é para tocar. */
  largada: number
  now: number
  chart: Chart
  seen: Map<number, { v: Verdict; at: number }>
  rotulo: RotuloAcorde
  cores: Map<string, string>
  fogo: Fogo
}

/** Um jeito de mostrar a pista. */
export type Desenho = {
  desenha: (q: Quadro) => void
  /** Onde a corda cruza a linha de toque. */
  toque: (W: number, H: number, corda: number) => [number, number]
  /** De onde o fogo sai. */
  brasas: (W: number, H: number) => Brasa[]
}

/** Nome do acorde por cima do bloco. A borda escura mantém a leitura quando ele passa de um bloco para o outro. */
export function nomeia(g: CanvasRenderingContext2D, texto: string, x: number, y: number, tam: number, largura: number) {
  g.font = `800 ${tam}px ${TEXTO}`
  const w = g.measureText(texto).width
  if (w > largura) g.font = `800 ${(tam * largura) / w}px ${TEXTO}`
  g.lineJoin = 'round'
  g.lineWidth = tam * 0.2
  g.strokeStyle = 'rgb(12 14 26 / 0.85)'
  g.strokeText(texto, x, y)
  g.fillStyle = '#fff'
  g.fillText(texto, x, y)
}

/** Sentido da palhetada: a seta aponta para onde a mão vai. */
export function seta(g: CanvasRenderingContext2D, x: number, y: number, tam: number, palhetada: Stroke, cor = 'rgb(18 21 42 / 0.8)') {
  const s = (palhetada === 'd' ? 1 : -1) * tam * 0.5
  g.beginPath()
  g.moveTo(x, y - s)
  g.lineTo(x, y + s)
  g.moveTo(x - tam * 0.36, y + s * 0.3)
  g.lineTo(x, y + s)
  g.lineTo(x + tam * 0.36, y + s * 0.3)
  g.lineWidth = tam * 0.17
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.strokeStyle = cor
  g.stroke()
  g.lineCap = 'butt'
}
