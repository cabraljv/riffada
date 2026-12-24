import { engine } from '../src/audio/engine'
import type { Verdict } from '../src/audio/judge'
import { Transport } from '../src/audio/transport'
import { chordChart, riff, type Chart, type ChartEvent } from '../src/music/chart'
import { chordColors } from '../src/music/highway'
import { CHORD_COLORS, V_COLOR } from '../src/ui/hud/highway/shared'
import { Fire } from '../src/ui/hud/highway/fire'
import { horizontal } from '../src/ui/hud/highway/horizontal'

const BPM = 92
const BARS = 8
/** Clean hits in a row that set the highway on fire, as in the app. */
export const FIRE = 10
/** Seconds around the beat. Kinder than the app: a space bar is not a guitar. */
const GREAT = 0.085
const GOOD = 0.19

/** Chord blocks and single notes, so a visitor sees both ways the highway talks. Repeated `times` times. */
export function demoChart(times: number): Chart {
  const parts = [chordChart('Em|G|D', 'down4', { bpm: BPM }), riff('6:0*1 6:3*1 5:0*1 5:2*1', { bpm: BPM, drums: 'rock' })]
  const events: ChartEvent[] = []
  let beats = 0
  for (let i = 0; i < times; i++) for (const p of parts) {
    events.push(...p.events.map((e) => ({ ...e, beat: e.beat + beats })))
    beats += p.beats
  }
  return { ...parts[0], events, beats, drums: 'rock' }
}

export type Score = { hits: number; total: number; streak: number }
type Hooks = {
  /** A chord or note was played: the 3D guitar follows. */
  onStrike: (e: ChartEvent) => void
  onScore: (s: Score) => void
  onEnd: (s: Score) => void
}

/** The app's own highway. Alone it plays itself, in silence; on request the visitor plays it with the space bar. */
export class HighwayDemo {
  private g: CanvasRenderingContext2D
  private fire = new Fire()
  private seen = new Map<number, { v: Verdict; at: number }>()
  private auto = demoChart(16)
  private chart = this.auto
  private colors = chordColors(this.auto.events, CHORD_COLORS)
  private band: Transport | null = null
  private started = performance.now()
  private next = 0
  private score: Score = { hits: 0, total: 0, streak: 0 }
  private raf = 0
  private last = 0
  private visible = false
  private W = 0
  private H = 0

  constructor(private canvas: HTMLCanvasElement, private hooks: Hooks, private reduced: boolean) {
    this.g = canvas.getContext('2d')!
    new ResizeObserver(() => this.resize()).observe(canvas)
    new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting
      if (!e.isIntersecting && this.band) this.stop()
      this.wake()
    }, { threshold: 0.05 }).observe(canvas)
  }

  get playing() {
    return !!this.band
  }

  /** Must run inside a click: this is what lets the browser make sound. */
  play() {
    this.stop()
    this.chart = demoChart(BARS / 4)
    this.reset()
    this.band = new Transport({ chart: this.chart, speed: 1, loop: false, guide: false, drums: true, click: false, onEnd: () => {
      const s = this.score
      this.stop()
      this.hooks.onEnd(s)
    } }, engine)
    this.band.play(0)
    this.wake()
  }
  stop() {
    if (!this.band) return
    this.band.o.onEnd = () => {}
    this.band.stop()
    this.band = null
    this.chart = this.auto
    this.started = performance.now()
    this.reset()
  }

  /** The visitor hit the space bar or tapped the highway. */
  hit() {
    if (!this.band) return
    const { events, bpm } = this.chart
    const at = this.beat - (engine.latency * bpm) / 60
    let best = -1
    events.forEach((e, i) => {
      if (!this.seen.has(i) && (best < 0 || Math.abs(e.beat - at) < Math.abs(events[best].beat - at))) best = i
    })
    if (best < 0) return
    const off = (Math.abs(events[best].beat - at) * 60) / bpm
    if (off > GOOD) return
    engine.strum(events[best].notes, { stroke: events[best].stroke, dur: (events[best].dur * 60) / bpm })
    this.judge(best, off <= GREAT ? 'perfect' : 'good')
  }

  private reset() {
    this.seen.clear()
    this.next = 0
    this.fire.putOut()
    this.score = { hits: 0, total: 0, streak: 0 }
  }

  private get beat() {
    return this.band ? this.band.beat : ((performance.now() - this.started) / 60_000) * BPM - 2
  }

  private judge(i: number, v: Verdict) {
    const e = this.chart.events[i]
    this.seen.set(i, { v, at: performance.now() })
    const ok = v !== 'miss'
    this.score = { hits: this.score.hits + Number(ok), total: this.score.total + 1, streak: ok ? this.score.streak + 1 : 0 }
    if (this.band) this.hooks.onScore(this.score)
    if (!ok) return
    this.hooks.onStrike(e)
    if (!this.reduced && this.W) for (const n of e.notes) {
      const [x, y] = horizontal.hitPoint(this.W, this.H, n.string)
      this.fire.burst(x, y, this.H, V_COLOR[v], v === 'perfect' ? 9 : 4)
    }
  }

  private advance(beat: number) {
    const { events, beats, bpm } = this.chart
    if (this.band) {
      const late = beat - ((GOOD + engine.latency) * bpm) / 60
      for (; this.next < events.length && events[this.next].beat < late; this.next++) if (!this.seen.has(this.next)) this.judge(this.next, 'miss')
      return
    }
    for (; this.next < events.length && events[this.next].beat <= beat; this.next++) this.judge(this.next, 'perfect')
    if (beat >= beats - 12) {
      this.started = performance.now()
      this.reset()
    }
  }

  private resize() {
    const d = Math.min(devicePixelRatio, 2)
    this.W = this.canvas.clientWidth
    this.H = this.canvas.clientHeight
    this.canvas.width = this.W * d
    this.canvas.height = this.H * d
    this.g.setTransform(d, 0, 0, d, 0, 0)
    this.draw(performance.now())
  }

  private wake() {
    if (this.raf || !this.visible) return
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }
  private frame = (now: number) => {
    this.raf = 0
    // Asked for less motion: the highway waits, still, until someone chooses to play.
    if (!this.reduced || this.band) this.advance(this.beat)
    this.draw(now)
    if (this.visible && (!this.reduced || this.band)) this.raf = requestAnimationFrame(this.frame)
  }

  private draw(now: number) {
    const { g, W, H, chart, seen, colors, fire } = this
    if (!W) return
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    fire.advance(dt, this.score.streak >= FIRE, horizontal.embers(W, H), H, this.reduced)
    g.clearRect(0, 0, W, H)
    horizontal.draw({ g, W, H, beat: this.reduced && !this.band ? 0.6 : this.beat, startBeat: 0, now, chart, seen, label: 'name', nameOf: (chord) => chord, colors, fire })
    fire.drawSparks(g)
  }
}
