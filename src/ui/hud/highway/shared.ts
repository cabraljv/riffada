import type { Verdict } from '../../../audio/judge'
import type { Chart, Stroke } from '../../../music/chart'
import type { ChordLabelMode } from '../../../types/highway'
import type { Ember, Fire } from './fire'

export const V_COLOR: Record<Verdict, string> = { perfect: '#2cc5a5', good: '#ffc629', miss: '#f0453a' }
/** Far from the green, yellow and red that say whether the note was right. */
export const CHORD_COLORS = ['#6aa5ff', '#ff9a4d', '#c08bff', '#ff8fc4', '#7fd4f2', '#d9b08a', '#9da8ff', '#e6a3e8']
export const LANES = ['E', 'A', 'D', 'G', 'B', 'e']
export const TEXT_FONT = '"Sofia Sans Variable", sans-serif'
export const TITLE = '"Grenze Gotisch Variable", serif'

/** Everything a frame of the highway needs to know. */
export type DrawFrame = {
  g: CanvasRenderingContext2D
  W: number
  H: number
  /** Position in the song, in beats. */
  beat: number
  /** During the count-in, what comes before the start is not to be played. */
  startBeat: number
  now: number
  chart: Chart
  seen: Map<number, { v: Verdict; at: number }>
  label: ChordLabelMode
  /** Writes the name of a chord in the language of the person. It comes from outside: the landing page also draws the highway, without the texts of the app. */
  nameOf: (chord: string) => string
  colors: Map<string, string>
  fire: Fire
}

/** One way of showing the highway. */
export type HighwayStyle = {
  draw: (q: DrawFrame) => void
  /** Where the string crosses the hit line. */
  hitPoint: (W: number, H: number, string: number) => [number, number]
  /** Where the fire comes out. */
  embers: (W: number, H: number) => Ember[]
}

/** Chord name over the block. The dark outline keeps it readable when it runs from one block into the next. */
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

/** Direction of the stroke: the arrow points to where the hand goes. */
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
