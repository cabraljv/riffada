import type { Verdict } from '../../../audio/judge'
import type { Chart, Stroke } from '../../../music/chart'
import type { ChordLabelMode } from '../../../types/highway'
import type { Ember, Fire } from './fire'

export const V_COLOR: Record<Verdict, string> = { perfect: '#2cc5a5', good: '#ffc629', miss: '#f0453a' }
/** Longe do verde, do amarelo e do vermelho, que dizem se a nota saiu certa. */
export const CHORD_COLORS = ['#6aa5ff', '#ff9a4d', '#c08bff', '#ff8fc4', '#7fd4f2', '#d9b08a', '#9da8ff', '#e6a3e8']
export const LANES = ['E', 'A', 'D', 'G', 'B', 'e']
export const TEXT_FONT = '"Sofia Sans Variable", sans-serif'
export const TITLE = '"Grenze Gotisch Variable", serif'

/** Tudo que um quadro da pista precisa saber. */
export type DrawFrame = {
  g: CanvasRenderingContext2D
  W: number
  H: number
  /** Posição da música, em tempos. */
  beat: number
  /** Na contagem de entrada, o que vem antes da largada não é para tocar. */
  startBeat: number
  now: number
  chart: Chart
  seen: Map<number, { v: Verdict; at: number }>
  label: ChordLabelMode
  colors: Map<string, string>
  fire: Fire
}

/** Um jeito de mostrar a pista. */
export type HighwayStyle = {
  draw: (q: DrawFrame) => void
  /** Onde a corda cruza a linha de toque. */
  hitPoint: (W: number, H: number, string: number) => [number, number]
  /** De onde o fogo sai. */
  embers: (W: number, H: number) => Ember[]
}

/** Nome do acorde por cima do bloco. A borda escura mantém a leitura quando ele passa de um bloco para o outro. */
export function writeName(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, width: number) {
  g.font = `800 ${size}px ${TEXT_FONT}`
  const w = g.measureText(text).width
  if (w > width) g.font = `800 ${(size * width) / w}px ${TEXT_FONT}`
  g.lineJoin = 'round'
  g.lineWidth = size * 0.2
  g.strokeStyle = 'rgb(12 14 26 / 0.85)'
  g.strokeText(text, x, y)
  g.fillStyle = '#fff'
  g.fillText(text, x, y)
}

/** Sentido da palhetada: a seta aponta para onde a mão vai. */
export function arrow(g: CanvasRenderingContext2D, x: number, y: number, size: number, stroke: Stroke, color = 'rgb(18 21 42 / 0.8)') {
  const s = (stroke === 'd' ? 1 : -1) * size * 0.5
  g.beginPath()
  g.moveTo(x, y - s)
  g.lineTo(x, y + s)
  g.moveTo(x - size * 0.36, y + s * 0.3)
  g.lineTo(x, y + s)
  g.lineTo(x + size * 0.36, y + s * 0.3)
  g.lineWidth = size * 0.17
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.strokeStyle = color
  g.stroke()
  g.lineCap = 'butt'
}
