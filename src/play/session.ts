import { EMPTY_TALLY, Judge, ONSET_BACK, worstSpot, type Outcome, type Spot, type Tally, type Verdict } from '../audio/judge'
import { micProblem, type MicFrame, type MicProblem } from '../audio/mic'
import { Transport, type RecordingTrack, type Engine } from '../audio/transport'
import type { LogEvent } from '../log/events'
import { likelyPosition } from '../music/fretboard'
import { earFor, type Chart, type ChartEvent } from '../music/chart'
import { NOTES } from '../music/theory'
import type { Mode } from '../types/mode'
import { Signal } from './signal'

const MOOD: Record<Verdict, number> = { perfect: 0.05, good: 0.02, miss: -0.08 }
const BAND = 0.75
/** Through the microphone the band goes down, so the app does not judge itself. */
const BAND_LOW = 0.4

export type PlaySettings = { mode: Mode; cable: boolean; speed: number; loop: boolean; guide: boolean; drums: boolean; click: boolean }
/** Everything the session uses from the world. In the app, the sound engine, the microphone and the log; in tests, fake parts. */
export type World = {
  /** It is also the clock: `engine.now` says where in the song we are. */
  engine: Engine & { readonly latency: number; setDrumVolume: (v: number) => void }
  input: { listen: (onFrame: (f: MicFrame) => void, onLost: () => void) => Promise<() => void> }
  log: { add: (e: LogEvent) => void; newAttempt: () => string }
  /** Time of the computer, in ms, only to tell the log how long the attempt took. */
  now: () => number
  /** Asked when it is time to log: the name only shows up after the input opens. */
  inputName: () => string
  notices: {
    /** The song is about to start, with the input already open. */
    started: () => void
    /** The person is practicing, even without touching the screen. */
    activity: () => void
    /** The input did not open and the session went on without judging. */
    mode: (m: Mode) => void
    event: (i: number) => void
    play: (notes: ChartEvent['notes']) => void
    markMiss: (string: number, fret: number | null) => void
  }
}
/** The recording of the song. Each speed has to be prepared before playing. */
export type PlayableRecording = RecordingTrack & {
  /** Returns false if another speed was asked for along the way. */
  prepare: (speed: number) => Promise<boolean>
  /** With an open microphone it goes down along with the band. */
  muted: (yes: boolean) => void
}
export type Result = { score: number | null; spot: Spot | null; silent?: boolean; skipped?: number }
/** What the screen shows. A new object on every change, and only when something changed. */
export type Board = {
  playing: boolean
  /** The recording is on its way or being stretched to the chosen speed. */
  preparing: boolean
  /** The count-in; 0 once the song has come in. */
  countIn: number
  /** Last event that went by; -1 before the first one. */
  index: number
  tally: Tally
  /** The outcome of each note so far. */
  answers: (Outcome | undefined)[]
  /** Mood of the crowd, from 0 to 1. */
  crowd: number
  result: Result | null
  /** Why it is not playing, or is playing without listening. */
  error: MicProblem | { t: 'recording' } | null
  /** The last attempt, to link the self-rating to it in the log. */
  attempt: string
}
const CLEARED = { tally: EMPTY_TALLY, answers: [], crowd: 0.5, result: null }

/** First event from a beat on. With none, returns the number of events. */
const first = (chart: Chart, beat: number) => {
  const i = chart.events.findIndex((e) => e.beat >= beat - 1e-6)
  return i < 0 ? chart.events.length : i
}
/** The same, to show on screen: after the last one, it stays there. */
const shownIndex = (chart: Chart, beat: number) => Math.min(chart.events.length - 1, first(chart, beat))

/** Playing a chart, from the start to the result: opens the input, starts the band, judges and logs. Knows nothing of the screen. */
export class Session {
  /** Position in beats and, during the count-in, the point the song will start from. */
  readonly position = new Signal<[number, number]>()
  /** The outcome of a note. `(-1, null)` tells the highway to clear the ones it has. */
  readonly answer = new Signal<[number, Outcome | null]>()
  private board: Board = { ...CLEARED, playing: false, preparing: false, countIn: 0, index: -1, error: null, attempt: '' }
  private subscribers = new Set<() => void>()
  private settings: PlaySettings | null = null
  private band: Transport | null = null
  private recording: PlayableRecording | undefined
  private judge: Judge | null = null
  private closeInput: (() => void) | null = null
  private openAttempt: { tid: string; t0: number } | null = null
  /** Changes on every start and every stop: whoever waited for the input to open checks whether it is still their turn. */
  private turn = 0
  /** Delay of the device learned so far: it holds for the next lap in the same mode. */
  private delay: { mode: Mode; s: number } | null = null
  /** Where the song starts from, in beats. */
  private start = 0
  /** Start or event, and lap, of the previous frame. */
  private seenAt: { at: number; lap: number } | null = null

  constructor(private world: World, private chart: Chart) {}

  subscribe = (f: () => void) => {
    this.subscribers.add(f)
    return () => void this.subscribers.delete(f)
  }
  read = () => this.board
  private update(p: Partial<Board>) {
    if ((Object.keys(p) as (keyof Board)[]).every((k) => Object.is(p[k], this.board[k]))) return
    this.board = { ...this.board, ...p }
    this.subscribers.forEach((f) => f())
  }

  /** Another song, or another version of it: starts over from zero. With `recording`, the chart brings its `beatTimes`. */
  change(chart: Chart, recording?: PlayableRecording) {
    // Stops the one that was playing before forgetting about it.
    this.interrupt()
    this.chart = chart
    this.recording = recording
    this.start = 0
    this.rewind()
    this.clear()
  }
  /** The switches take effect at once, with the song playing. */
  adjust(a: PlaySettings) {
    this.settings = a
    if (this.band) Object.assign(this.band.o, { guide: a.guide && (a.mode !== 'mic' || a.cable), drums: a.drums, click: a.click })
  }
  changeSpeed(speed: number) {
    const { band, recording, chart, turn } = this
    if (!recording || !band?.playing) return band?.setSpeed(speed)
    // The old speed goes on until the new one is ready, and the new one comes in at the start of the bar.
    this.update({ preparing: true })
    void recording.prepare(speed).catch(() => false).then((applied) => {
      if (!applied || turn !== this.turn) return
      this.update({ preparing: false })
      const bar = Math.floor(Math.max(band.from, band.beat) / chart.meter) * chart.meter
      band.setSpeed(speed)
      this.seek(bar % chart.beats)
    })
  }

  /** `section` is the bars [from, to) of the song, when the chart is only a piece of it. */
  async begin(a: PlaySettings, section?: [number, number]) {
    // Never two bands at once: whatever is playing or opening stops here.
    this.interrupt()
    const turn = ++this.turn
    const { chart } = this
    const { engine, input, log, notices } = this.world
    this.settings = a
    this.update({ error: null })
    this.clear()
    engine.start()
    let { mode } = a
    let onFrame: ((f: MicFrame) => void) | null = null
    if (mode === 'mic') {
      try {
        const close = await input.listen((f) => {
          if (f.onset) notices.activity()
          onFrame?.(f)
        }, () => {
          if (turn !== this.turn) return
          this.rewind()
          this.update({ error: { t: 'disconnected' } })
        })
        // The person may have left the screen while the browser was asking for permission.
        if (turn !== this.turn) return close()
        this.closeInput = close
      } catch (e) {
        if (turn !== this.turn) return
        this.update({ error: micProblem(e) })
        // The guitar on the cable is the person's choice: a loose cable must not turn the judging off for good.
        if (a.cable) return
        mode = 'free'
        this.settings = { ...this.settings, mode }
        notices.mode(mode)
      }
    }
    let { speed } = a
    const { recording } = this
    if (recording) {
      this.update({ preparing: true })
      try {
        // The person may change the speed while waiting.
        do {
          speed = this.settings.speed
          await recording.prepare(speed)
          if (turn !== this.turn) return
        } while (speed !== this.settings.speed)
      } catch {
        if (turn !== this.turn) return
        this.interrupt()
        this.update({ error: { t: 'recording' } })
        return
      }
      this.update({ preparing: false })
    }
    // Only now: the microphone permission request would knock full screen down.
    notices.started()
    // On the microphone, the guide goes silent and the band goes down. On the cable there is no need.
    const openMic = mode === 'mic' && !a.cable
    engine.setDrumVolume(openMic ? BAND_LOW : BAND)
    recording?.muted(openMic)
    const judges = mode !== 'free'
    const band = (this.band = new Transport({
      chart, recording, speed, loop: a.loop && !judges, guide: a.guide && !openMic, drums: a.drums, click: a.click,
      onEnd: () => this.finished(mode),
    }, engine))
    const tid = log.newAttempt()
    this.update({ attempt: tid })
    const ear = earFor(chart)
    this.judge = judges
      ? new Judge(ear.events, (i) => band.timeOf(chart.events[i].beat), (i, o) => this.answered(i, o, { tid, mode, bar: section?.[0] ?? 0 }),
        this.delay?.mode === mode ? this.delay.s : engine.latency)
      : null
    if (mode === 'mic') {
      onFrame = (f) => {
        if (!this.judge || !band.playing || band.beat < band.from - 0.5) return
        if (f.onset) this.judge.onset(f.at - ONSET_BACK)
        this.judge.hear(f.samples, f.rate * ear.rate, f.at)
        this.judge.expire(f.at, 0.42)
      }
    }
    this.openAttempt = { tid, t0: this.world.now() }
    log.add({
      type: 'attempt', tid, style: chart.kind, mode, bpm: chart.bpm, speed, bars: chart.beats / chart.meter, events: chart.events.length,
      ...(section ? { section } : {}), loop: band.o.loop, guide: band.o.guide, drums: a.drums, click: a.click,
      // The name of a headset may carry the person's name; that of a multi-effects or audio interface is of interest.
      input: a.cable ? this.world.inputName() : '', cable: a.cable, latency: engine.latency,
    })
    if (this.start) this.judge?.seek(first(chart, this.start))
    this.seenAt = null
    band.play(this.start)
    // Whatever the person changed while the input was opening.
    this.adjust(this.settings)
    this.update({ playing: true })
  }

  /** Stops and goes back to where it started from. */
  rewind() {
    this.interrupt()
    this.update({ index: this.start ? shownIndex(this.chart, this.start) : -1 })
    // The colors of the last lap must not stay on the stopped highway.
    this.answer.emit(-1, null)
    this.position.emit(this.start, 0)
  }
  /** The person says they are done: goes back to the start and asks how it went. */
  finish() {
    this.start = 0
    this.rewind()
    this.update({ result: { score: null, spot: null } })
  }
  /** Stops wherever it is, without tidying the screen. Meant for leaving it. */
  interrupt() {
    this.closeAttempt(false)
    this.turn++
    this.band?.stop()
    this.closeInput?.()
    this.closeInput = null
    this.world.engine.setDrumVolume(BAND)
    this.update({ playing: false, preparing: false, countIn: 0 })
  }

  /** Takes the song to a beat. While playing, it starts again from there with a count-in; stopped, that is where it will start. */
  seek(beat: number) {
    const { chart, band, judge } = this
    const target = Math.min(Math.max(0, beat), Math.max(0, chart.beats - 1))
    this.start = target
    if (band?.playing) {
      band.stop()
      if (judge) {
        judge.seek(first(chart, target))
        this.update({ tally: judge.tally, answers: [...judge.outcomes] })
      }
      this.answer.emit(-1, null)
      band.play(target)
    } else {
      this.update({ index: target ? shownIndex(chart, target) : -1 })
      this.position.emit(target, 0)
    }
    if (chart.events.length) this.world.notices.event(shownIndex(chart, target))
  }

  /** A tap to the rhythm, on the screen or on the keyboard. */
  hits() {
    if (this.band?.playing) this.judge?.tap(this.world.engine.now)
  }

  /** The screen calls it on every frame while playing. It only reads the clock: the judging does not depend on how many frames come out. */
  frame() {
    const { chart, band } = this
    const { notices, engine } = this.world
    if (!band?.playing) return
    notices.activity()
    const beat = band.beat
    const countingIn = beat < band.from
    const lap = Math.max(0, Math.floor(beat / chart.beats))
    const local = beat < 0 ? beat : beat - lap * chart.beats
    this.position.emit(beat >= chart.beats && !band.o.loop ? chart.beats : local, countingIn ? band.from : 0)
    this.update({ countIn: countingIn ? Math.min(chart.meter, chart.meter + Math.floor(beat - band.from) + 1) : 0 })
    if (this.settings?.mode === 'tap') this.judge?.expire(engine.now)
    let i = -1
    if (!countingIn) for (let k = 0; k < chart.events.length && chart.events[k].beat <= local + 0.02; k++) i = k
    // During the count-in, each start has its own number: going back twice in a row also updates the screen.
    const at = countingIn ? -1 - band.from : i
    if (this.seenAt?.at === at && this.seenAt.lap === lap) return
    this.seenAt = { at, lap }
    this.update({ index: countingIn && band.from ? shownIndex(chart, band.from) : i })
    if (i < 0) return
    notices.play(chart.events[i].notes)
    notices.event(i)
  }

  private clear() {
    this.update(CLEARED)
    this.answer.emit(-1, null)
  }

  private answered(i: number, o: Outcome, { tid, mode, bar }: { tid: string; mode: Mode; bar: number }) {
    const { chart, judge, band } = this
    const { log, notices } = this.world
    this.answer.emit(i, o)
    const e = chart.events[i]
    // Red on the guitar: the string that failed in the chord, or where the wrong note is.
    if (o.slip) notices.markMiss(6 - o.slip.string, null)
    else if (o.reason === 'note' && o.heardAs && e.notes.length === 1) {
      const where = likelyPosition(NOTES.indexOf(o.heardAs), e.notes[0])
      if (where) notices.markMiss(where.string, where.fret)
    }
    log.add({
      type: 'note', tid, i, beat: e.beat, bar: Math.floor(e.beat / chart.meter) + bar, v: o.v, reason: o.reason, heard: o.heardAs, offset: o.ms, slip: o.slip,
      target: { chord: e.chord, notes: e.notes.map((n) => ({ string: n.string, fret: n.fret, finger: n.finger })), technique: e.tech, stroke: e.stroke },
      previous: chart.events[i - 1]?.chord, bpm: Math.round(chart.bpm * band!.o.speed), mode, listening: judge!.awake,
    })
    this.update({ tally: judge!.tally, answers: [...judge!.outcomes], crowd: Math.min(1, Math.max(0, this.board.crowd + MOOD[o.v])) })
  }

  private finished(mode: Mode) {
    const { chart, judge } = this
    judge?.expire(Infinity)
    const silent = !!judge && !judge.awake
    if (judge && !silent) this.delay = { mode, s: judge.delay }
    const result: Result = {
      score: judge ? judge.score : null,
      spot: judge ? worstSpot(chart.events, judge.outcomes, chart.meter, chart.beats / chart.meter) : null,
      silent, skipped: judge?.skipped ?? 0,
    }
    this.closeAttempt(true)
    this.start = 0
    this.rewind()
    this.update({ result })
  }

  /** Closes the attempt in the log. Stopping midway counts too: giving up is information. */
  private closeAttempt(complete: boolean) {
    const a = this.openAttempt
    if (!a) return
    this.openAttempt = null
    const j = this.judge
    const { perfect, good, miss, best } = j?.tally ?? EMPTY_TALLY
    this.world.log.add({ type: 'end', tid: a.tid, complete, score: j?.awake ? j.score : null, perfect, good, miss, streak: best, ms: this.world.now() - a.t0 })
  }
}
