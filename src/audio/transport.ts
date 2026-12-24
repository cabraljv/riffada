import type { Chart } from '../music/chart'
import { secondsAt, beatAt } from '../music/clock'
import type { engine } from './engine'

/** What the band uses of the sound engine. `now` is the clock of everything. */
export type Engine = Pick<typeof engine, 'now' | 'start' | 'tone' | 'click' | 'drum' | 'strum' | 'silence'>

/** The recording that plays along, as the band sees it. */
export type RecordingTrack = {
  /** Plays from second `sec` of it, for `duration` seconds of it, when the audio clock reaches `at`. */
  play: (at: number, sec: number, duration: number) => void
  silence: () => void
}

export type TransportOpts = {
  chart: Chart
  speed: number
  loop: boolean
  /** Sound of the guide guitar. */
  guide: boolean
  drums: boolean
  click: boolean
  recording?: RecordingTrack
  onEnd: () => void
}

/**
 * Plays a Chart with drums, guide and, if there is one, the recording. The position comes from the audio clock, so it
 * never drifts. With a recording, the tempo is the one it has, beat by beat.
 */
export class Transport {
  private timer: ReturnType<typeof setInterval> | undefined
  private anchorTime = 0
  private anchorBeat = 0
  /** Laps of the loop for which the recording has already been scheduled. */
  private laps = 0
  private nextEvent = 0
  private nextStep = 0
  /** Where this start leaves from. Anything before it is the count-in. */
  from = 0
  playing = false
  constructor(public o: TransportOpts, private engine: Engine) {}

  /**
   * Second of the song at each beat. The count-in always goes at the song's own tempo, whatever there is before the
   * start.
   */
  private sec(beat: number) {
    const { chart } = this.o
    return beat < this.from ? secondsAt(chart, this.from) - ((this.from - beat) * 60) / chart.bpm : secondsAt(chart, beat)
  }
  /** How long, in clock seconds, the piece of the song between two beats lasts. */
  private duration(from: number, to: number) {
    return (this.sec(to) - this.sec(from)) / this.o.speed
  }
  /** Current beat; before `from` during the count-in. It does not reset when the loop goes around. */
  get beat() {
    if (!this.playing) return this.anchorBeat
    const { chart, speed } = this.o
    const s = this.sec(this.anchorBeat) + (this.engine.now - this.anchorTime) * speed
    const startSec = this.sec(this.from)
    return s < startSec ? this.from - ((startSec - s) * chart.bpm) / 60 : beatAt(chart, s)
  }
  timeOf(beat: number) {
    return this.anchorTime + this.duration(this.anchorBeat, beat)
  }

  play(from = 0) {
    this.engine.start()
    this.engine.tone = this.o.chart.tone
    this.from = from
    this.anchorBeat = from - this.o.chart.meter
    this.anchorTime = this.engine.now + 0.12
    this.nextStep = Math.round(this.anchorBeat * 4)
    this.nextEvent = this.indexAt(from)
    this.playing = true
    this.laps = 0
    this.scheduleRecording(from)
    this.timer = setInterval(() => this.tick(), 25)
    this.tick()
  }
  stop() {
    if (this.playing) this.anchorBeat = Math.max(0, this.beat)
    this.playing = false
    clearInterval(this.timer)
    this.engine.silence()
    this.o.recording?.silence()
  }
  /** Schedules the recording from there to the end of the lap. */
  private scheduleRecording(from: number) {
    const { chart, recording } = this.o
    if (!recording || !chart.beatTimes) return
    const lap = Math.floor(from / chart.beats)
    const sec = secondsAt(chart, from - lap * chart.beats)
    // From the start, what the recording has before the first bar plays under the count-in.
    const before = from ? 0 : Math.max(0, Math.min(sec, (chart.meter * 60) / chart.bpm))
    recording.play(this.timeOf(from) - before / this.o.speed, sec - before, chart.beatTimes[chart.beats] - sec + before)
  }
  setSpeed(speed: number) {
    if (this.playing) {
      this.anchorBeat = this.beat
      this.anchorTime = this.engine.now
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
    const horizon = this.engine.now + 0.14
    for (;;) {
      const at = this.timeOf(this.nextStep / 4)
      if (at > horizon) break
      const beat = this.nextStep / 4
      const inBar = ((this.nextStep % (chart.meter * 4)) + chart.meter * 4) % (chart.meter * 4)
      const over = !loop && beat >= chart.beats
      if (at >= this.engine.now - 0.05 && !over) {
        if (beat < this.from) {
          if (inBar % 4 === 0) this.engine.click(at, inBar === 0)
        } else {
          if (drums) this.engine.drum(chart.drums, inBar, at)
          if (click && inBar % 4 === 0) this.engine.click(at, inBar === 0)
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
      if (guide && at >= this.engine.now - 0.05) {
        this.engine.strum(chart.offsets ? e.notes.map((n) => ({ ...n, fret: n.fret + chart.offsets![n.string] })) : e.notes, { at, stroke: e.stroke, dur: this.duration(e.beat, e.beat + e.dur) * 0.96, tech: e.tech, spread: e.stroke ? 0.011 : 0.002 })
      }
      this.nextEvent++
    }
    if (loop && this.timeOf((this.laps + 1) * chart.beats) < horizon + 0.2) this.scheduleRecording(++this.laps * chart.beats)
    if (!loop && this.beat >= chart.beats + 0.5) {
      this.stop()
      this.anchorBeat = 0
      this.o.onEnd()
    }
  }
}
