import type { Chart } from '../music/chart'
import { engine } from './engine'

export type TransportOpts = {
  chart: Chart
  speed: number
  loop: boolean
  /** Som da guitarra-guia. */
  guide: boolean
  drums: boolean
  click: boolean
  onEnd: () => void
}

/** Toca um Chart com bateria e guia. A posição sai do relógio do áudio, então nunca desvia. */
export class Transport {
  private timer = 0
  private anchorTime = 0
  private anchorBeat = 0
  private nextEvent = 0
  private nextStep = 0
  /** De onde esta largada parte. Antes disso é contagem de entrada. */
  from = 0
  playing = false
  constructor(public o: TransportOpts) {}

  private get spb() {
    return 60 / (this.o.chart.bpm * this.o.speed)
  }
  /** Tempo atual; antes de `from` durante a contagem de entrada. Não zera ao dar a volta no loop. */
  get beat() {
    return this.playing ? this.anchorBeat + (engine.now - this.anchorTime) / this.spb : this.anchorBeat
  }
  timeOf(beat: number) {
    return this.anchorTime + (beat - this.anchorBeat) * this.spb
  }

  play(from = 0) {
    engine.start()
    engine.tone = this.o.chart.tone
    this.from = from
    this.anchorBeat = from - this.o.chart.meter
    this.anchorTime = engine.now + 0.12
    this.nextStep = Math.round(this.anchorBeat * 4)
    this.nextEvent = this.indexAt(from)
    this.playing = true
    this.timer = window.setInterval(() => this.tick(), 25)
    this.tick()
  }
  stop() {
    if (this.playing) this.anchorBeat = Math.max(0, this.beat)
    this.playing = false
    clearInterval(this.timer)
    engine.silence()
  }
  setSpeed(speed: number) {
    if (this.playing) {
      this.anchorBeat = this.beat
      this.anchorTime = engine.now
    }
    this.o.speed = speed
  }

  private indexAt(beat: number) {
    const { events, beats } = this.o.chart
    const lap = Math.floor(beat / beats)
    const i = events.findIndex((e) => e.beat >= beat - lap * beats - 1e-6)
    return lap * events.length + (i < 0 ? events.length : i)
  }

  private tick() {
    const { chart, loop, guide, drums, click } = this.o
    const horizon = engine.now + 0.14
    for (;;) {
      const at = this.timeOf(this.nextStep / 4)
      if (at > horizon) break
      const beat = this.nextStep / 4
      const inBar = ((this.nextStep % (chart.meter * 4)) + chart.meter * 4) % (chart.meter * 4)
      const over = !loop && beat >= chart.beats
      if (at >= engine.now - 0.05 && !over) {
        if (beat < this.from) {
          if (inBar % 4 === 0) engine.click(at, inBar === 0)
        } else {
          if (drums) engine.drum(chart.drums, inBar, at)
          if (click && inBar % 4 === 0) engine.click(at, inBar === 0)
        }
      }
      this.nextStep++
    }
    while (chart.events.length) {
      const lap = Math.floor(this.nextEvent / chart.events.length)
      if (lap > 0 && !loop) break
      const e = chart.events[this.nextEvent % chart.events.length]
      const at = this.timeOf(lap * chart.beats + e.beat)
      if (at > horizon) break
      if (guide && at >= engine.now - 0.05) {
        engine.strum(chart.soa ? e.notes.map((n) => ({ ...n, fret: n.fret + chart.soa![n.string] })) : e.notes, { at, stroke: e.stroke, dur: e.dur * this.spb * 0.96, tech: e.tech, spread: e.stroke ? 0.011 : 0.002 })
      }
      this.nextEvent++
    }
    if (!loop && this.beat >= chart.beats + 0.5) {
      this.stop()
      this.anchorBeat = 0
      this.o.onEnd()
    }
  }
}
