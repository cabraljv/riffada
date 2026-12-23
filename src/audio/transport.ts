import type { Chart } from '../music/chart'
import { segundosEm, tempoEm } from '../music/relogio'
import type { engine } from './engine'

/** O que a banda usa do motor de som. `now` é o relógio de tudo. */
export type Som = Pick<typeof engine, 'now' | 'start' | 'tone' | 'click' | 'drum' | 'strum' | 'silence'>

/** A gravação que toca junto, vista pela banda. */
export type Faixa = {
  /** Toca a partir do segundo `seg` dela, por `dura` segundos dela, quando o relógio do áudio chegar em `at`. */
  toca: (at: number, seg: number, dura: number) => void
  cala: () => void
}

export type TransportOpts = {
  chart: Chart
  speed: number
  loop: boolean
  /** Som da guitarra-guia. */
  guide: boolean
  drums: boolean
  click: boolean
  gravacao?: Faixa
  onEnd: () => void
}

/**
 * Toca um Chart com bateria, guia e, se houver, a gravação. A posição sai do relógio do áudio, então nunca desvia.
 * Com gravação, o andamento é o dela, batida a batida.
 */
export class Transport {
  private timer: ReturnType<typeof setInterval> | undefined
  private anchorTime = 0
  private anchorBeat = 0
  /** Voltas do loop em que a gravação já foi agendada. */
  private voltas = 0
  private nextEvent = 0
  private nextStep = 0
  /** De onde esta largada parte. Antes disso é contagem de entrada. */
  from = 0
  playing = false
  constructor(public o: TransportOpts, private som: Som) {}

  /** Segundo da música em cada tempo. A contagem anda sempre no andamento dela, haja o que houver antes da largada. */
  private seg(beat: number) {
    const { chart } = this.o
    return beat < this.from ? segundosEm(chart, this.from) - ((this.from - beat) * 60) / chart.bpm : segundosEm(chart, beat)
  }
  /** Quanto dura, em segundos de relógio, o pedaço de música entre dois tempos. */
  private dura(de: number, ate: number) {
    return (this.seg(ate) - this.seg(de)) / this.o.speed
  }
  /** Tempo atual; antes de `from` durante a contagem de entrada. Não zera ao dar a volta no loop. */
  get beat() {
    if (!this.playing) return this.anchorBeat
    const { chart, speed } = this.o
    const s = this.seg(this.anchorBeat) + (this.som.now - this.anchorTime) * speed
    const largada = this.seg(this.from)
    return s < largada ? this.from - ((largada - s) * chart.bpm) / 60 : tempoEm(chart, s)
  }
  timeOf(beat: number) {
    return this.anchorTime + this.dura(this.anchorBeat, beat)
  }

  play(from = 0) {
    this.som.start()
    this.som.tone = this.o.chart.tone
    this.from = from
    this.anchorBeat = from - this.o.chart.meter
    this.anchorTime = this.som.now + 0.12
    this.nextStep = Math.round(this.anchorBeat * 4)
    this.nextEvent = this.indexAt(from)
    this.playing = true
    this.voltas = 0
    this.grava(from)
    this.timer = setInterval(() => this.tick(), 25)
    this.tick()
  }
  stop() {
    if (this.playing) this.anchorBeat = Math.max(0, this.beat)
    this.playing = false
    clearInterval(this.timer)
    this.som.silence()
    this.o.gravacao?.cala()
  }
  /** Agenda a gravação dali até o fim da volta. */
  private grava(de: number) {
    const { chart, gravacao } = this.o
    if (!gravacao || !chart.marcas) return
    const volta = Math.floor(de / chart.beats)
    const seg = segundosEm(chart, de - volta * chart.beats)
    // Do começo, o que a gravação tem antes do primeiro compasso soa por baixo da contagem.
    const antes = de ? 0 : Math.max(0, Math.min(seg, (chart.meter * 60) / chart.bpm))
    gravacao.toca(this.timeOf(de) - antes / this.o.speed, seg - antes, chart.marcas[chart.beats] - seg + antes)
  }
  setSpeed(speed: number) {
    if (this.playing) {
      this.anchorBeat = this.beat
      this.anchorTime = this.som.now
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
    const horizon = this.som.now + 0.14
    for (;;) {
      const at = this.timeOf(this.nextStep / 4)
      if (at > horizon) break
      const beat = this.nextStep / 4
      const inBar = ((this.nextStep % (chart.meter * 4)) + chart.meter * 4) % (chart.meter * 4)
      const over = !loop && beat >= chart.beats
      if (at >= this.som.now - 0.05 && !over) {
        if (beat < this.from) {
          if (inBar % 4 === 0) this.som.click(at, inBar === 0)
        } else {
          if (drums) this.som.drum(chart.drums, inBar, at)
          if (click && inBar % 4 === 0) this.som.click(at, inBar === 0)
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
      if (guide && at >= this.som.now - 0.05) {
        this.som.strum(chart.soa ? e.notes.map((n) => ({ ...n, fret: n.fret + chart.soa![n.string] })) : e.notes, { at, stroke: e.stroke, dur: this.dura(e.beat, e.beat + e.dur) * 0.96, tech: e.tech, spread: e.stroke ? 0.011 : 0.002 })
      }
      this.nextEvent++
    }
    if (loop && this.timeOf((this.voltas + 1) * chart.beats) < horizon + 0.2) this.grava(++this.voltas * chart.beats)
    if (!loop && this.beat >= chart.beats + 0.5) {
      this.stop()
      this.anchorBeat = 0
      this.o.onEnd()
    }
  }
}
