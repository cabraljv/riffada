import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MicFrame } from '../src/audio/mic'
import type { LogEvent } from '../src/log/events'
import { chordChart, type ChartEvent } from '../src/music/chart'
import { Session, type PlaySettings, type World } from '../src/play/session'
import { problem } from '../src/ui/content'
import { listenTo, recordTape } from './guitarist'

/** A whole run in Node: no screen, no browser and no module replaced. The clock is the fake one of Vitest. */
const chart = chordChart('Em|G|D|C', 'down4', { bpm: 75 })
const PLAY_SETTINGS: PlaySettings = { mode: 'mic', cable: false, speed: 0.8, loop: false, guide: true, drums: true, click: false }
/** One bar of count-in, at one beat per second, plus the slack of the scheduling. */
const COUNT_IN = 4.12

type Played = Pick<ChartEvent, 'beat' | 'notes'>
function assemble() {
  const zero = Date.now()
  const now = () => (Date.now() - zero) / 1000
  const x = {
    now, events: [] as LogEvent[], notices: [] as string[], sounds: [] as string[], volume: 0, openInputs: 0,
    hear: null as ((f: MicFrame) => void) | null, unplug: () => {}, refuses: null as unknown,
  }
  const sound = (name: string) => () => void x.sounds.push(name)
  let n = 0
  const world: World = {
    engine: {
      get now() { return now() },
      latency: 0, tone: 'crunch', start: () => null as never, silence() {}, setDrumVolume: (v) => void (x.volume = v),
      click: sound('click'), drum: sound('drums'), strum: sound('guide'),
    },
    input: {
      listen: async (hear, onLost) => {
        if (x.refuses) throw x.refuses
        Object.assign(x, { hear, unplug: onLost })
        x.openInputs++
        return () => {
          x.hear = null
          x.openInputs--
        }
      },
    },
    log: { add: (e) => void x.events.push(e), newAttempt: () => `t${++n}` },
    now: Date.now,
    inputName: () => 'Line',
    notices: {
      started: () => void x.notices.push('started'), activity() {}, mode: (m) => void x.notices.push(`mode:${m}`),
      event: (i) => void x.notices.push(`event:${i}`), play() {}, markMiss: (string, fret) => void x.notices.push(`miss:${string}/${fret}`),
    },
  }
  return { ...x, x, s: new Session(world, chart) }
}
/** Lets time go by, with the band scheduling and the screen counting frames. */
const advance = (s: Session, seconds: number, frames = true) => {
  for (let t = 0; t < seconds * 1000 - 0.5; t += 20) {
    vi.advanceTimersByTime(20)
    if (frames) s.frame()
  }
}
/** The person plays `strokes` from the count-in on, and the input delivers the sound at the moment it happens. */
const play = ({ s, x }: ReturnType<typeof assemble>, strokes: Played[], seconds: number, frames = true) => {
  const zero = x.now()
  listenTo(recordTape(strokes.map((e) => ({ at: COUNT_IN + e.beat, notes: e.notes })), seconds), (f) => {
    vi.advanceTimersByTime(Math.round((zero + f.at - x.now()) * 1000))
    if (frames) s.frame()
    x.hear?.({ ...f, at: zero + f.at, level: 0.1 })
  })
}

beforeEach(() => void vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: 1e12 }))
afterEach(() => void vi.useRealTimers())

describe('one run with the guitar', () => {
  it('all right: counts in, follows, gives the full score, logs and closes the input', async () => {
    const m = assemble()
    await m.s.begin(PLAY_SETTINGS)
    expect(m.s.read()).toMatchObject({ playing: true, index: -1, result: null, attempt: 't1' })
    play(m, chart.events, 22)
    expect(m.s.read()).toMatchObject({ playing: false, countIn: 0, index: -1, error: null, result: { score: 1, spot: null, silent: false, skipped: 0 } })
    expect(m.s.read().tally).toMatchObject({ perfect: 16, good: 0, miss: 0, best: 16 })
    expect(m.s.read().crowd).toBe(1)
    expect(m.events.map((e) => e.type)).toEqual(['attempt', ...Array(16).fill('note'), 'end'])
    expect(m.events.at(-1)).toMatchObject({ tid: 't1', complete: true, score: 1, perfect: 16, streak: 16 })
    expect(m.notices.slice(0, 17)).toEqual(['started', ...chart.events.map((_, i) => `event:${i}`)])
    expect(m.x.openInputs).toBe(0)
  })
  it('a swapped chord and a forgotten one are misses, with the reason and the spot to practice', async () => {
    const m = assemble()
    const em = chart.events[0].notes
    await m.s.begin(PLAY_SETTINGS)
    // In the bar of G comes E minor, and in the one of D only the first strum.
    play(m, chart.events.flatMap((e) => (e.beat >= 4 && e.beat < 8 ? [{ ...e, notes: em }] : e.beat > 8 && e.beat < 12 ? [] : [e])), 22)
    const { answers, result } = m.s.read()
    expect(answers.slice(0, 4).every((o) => o?.v === 'perfect')).toBe(true)
    expect(answers.slice(4, 8)).toMatchObject(Array(4).fill({ v: 'miss', reason: 'note', heardAs: 'Em' }))
    expect(answers.slice(9, 12)).toMatchObject(Array(3).fill({ v: 'miss', reason: 'silence' }))
    expect(result).toMatchObject({ silent: false, spot: { from: 1, to: 3, misses: 7 } })
  })
  it('the score does not depend on the screen counting frames', async () => {
    const m = assemble()
    await m.s.begin(PLAY_SETTINGS)
    play(m, chart.events, 22, false)
    expect(m.s.read().result?.score).toBe(1)
  })
  it('a run with no sound at all does not count', async () => {
    const m = assemble()
    await m.s.begin(PLAY_SETTINGS)
    play(m, [], 22)
    expect(m.s.read().result).toMatchObject({ silent: true })
    expect(m.events.at(-1)).toMatchObject({ type: 'end', complete: true, score: null })
  })
  it('on the microphone the guide goes silent and the band goes down; on the cable, no', async () => {
    const m = assemble()
    await m.s.begin(PLAY_SETTINGS)
    advance(m.s, 6)
    expect([m.x.volume, m.sounds.includes('guide'), m.sounds.includes('drums')]).toEqual([0.4, false, true])
    await m.s.begin({ ...PLAY_SETTINGS, cable: true })
    advance(m.s, 6)
    expect([m.x.volume, m.sounds.includes('guide')]).toEqual([0.75, true])
    expect(m.events.filter((e) => e.type === 'attempt')).toMatchObject([{ input: '', guide: false }, { input: 'Line', guide: true }])
  })
})

describe('audio input', () => {
  it('cable unplugged midway stops the song and says so; playing again clears the message', async () => {
    const m = assemble()
    await m.s.begin(PLAY_SETTINGS)
    advance(m.s, 6)
    m.x.unplug()
    expect(m.s.read()).toMatchObject({ playing: false, result: null })
    expect(m.s.read().error).toEqual({ t: 'disconnected' })
    expect(problem(m.s.read().error!)).toContain('The audio input was disconnected')
    expect(m.x.openInputs).toBe(0)
    const oldUnplug = m.x.unplug
    await m.s.begin(PLAY_SETTINGS)
    // A late notice from the previous run does not knock this one down.
    oldUnplug()
    expect(m.s.read()).toMatchObject({ playing: true, error: null })
  })
  it('an input that does not open: without a cable goes on unjudged, with a cable does not start', async () => {
    const m = assemble()
    m.x.refuses = new DOMException('', 'NotFoundError')
    await m.s.begin(PLAY_SETTINGS)
    expect([m.s.read().playing, m.notices]).toEqual([true, ['mode:free', 'started']])
    advance(m.s, 22)
    expect(m.s.read().result).toMatchObject({ score: null })
    await m.s.begin({ ...PLAY_SETTINGS, cable: true })
    expect(m.s.read().playing).toBe(false)
    expect(m.s.read().error).toEqual({ t: 'noInput' })
    expect(problem(m.s.read().error!)).toContain('No audio input found')
    expect(m.events.filter((e) => e.type === 'attempt')).toHaveLength(1)
  })
  it('two starts in a row leave only one band and one input', async () => {
    const m = assemble()
    await Promise.all([m.s.begin(PLAY_SETTINGS), m.s.begin(PLAY_SETTINGS)])
    expect(m.x.openInputs).toBe(1)
    expect(m.events.map((e) => e.type)).toEqual(['attempt'])
    m.s.interrupt()
    expect([m.x.openInputs, vi.getTimerCount()]).toEqual([0, 0])
  })
})

describe('without listening', () => {
  it('tapping the rhythm, what a jump leaves unplayed is not a miss', async () => {
    const m = assemble()
    await m.s.begin({ ...PLAY_SETTINGS, mode: 'tap' })
    advance(m.s, COUNT_IN)
    m.s.hits()
    expect(m.s.read().tally.perfect).toBe(1)
    m.s.seek(12)
    advance(m.s, 1)
    expect([m.s.read().countIn, m.s.position.last?.[1]]).toEqual([1, 12])
    advance(m.s, 12)
    expect(m.s.read().result).toMatchObject({ skipped: 11 })
    expect(m.s.read().tally).toMatchObject({ perfect: 1, miss: 4 })
  })
  it('in a loop it goes around and only ends when the person finishes', async () => {
    const m = assemble()
    await m.s.begin({ ...PLAY_SETTINGS, mode: 'free', loop: true })
    advance(m.s, COUNT_IN + 17)
    expect(m.notices.filter((a) => a === 'event:0')).toHaveLength(2)
    m.s.finish()
    expect(m.s.read()).toMatchObject({ playing: false, result: { score: null, spot: null } })
    expect(m.events.at(-1)).toMatchObject({ type: 'end', complete: false })
  })
  it('the screen is only told when something changed', async () => {
    const m = assemble()
    let notices = 0
    m.s.subscribe(() => notices++)
    await m.s.begin({ ...PLAY_SETTINGS, mode: 'free' })
    notices = 0
    // Four numbers of the count-in and its end, along with four events.
    advance(m.s, COUNT_IN + 3.5)
    expect(notices).toBeLessThanOrEqual(10)
  })
})

describe('with the recording', () => {
  // The recording starts at 75 bpm and ends slower.
  const recorded = { ...chart, beatTimes: Array.from({ length: chart.beats + 1 }, (_, i) => i * 0.8 + (i > 8 ? (i - 8) * 0.1 : 0)) }
  /** `ready` finishes the preparation that is waiting. */
  const track = () => {
    const f = { asked: [] as number[], plays: [] as number[][], silenced: 0, ducked: false, ready: (_ok: boolean) => {}, fail: (_e: Error) => {} }
    return {
      f,
      g: {
        prepare: (v: number) => { f.asked.push(v); return new Promise<boolean>((yes, no) => Object.assign(f, { ready: yes, fail: no })) },
        play: (...a: number[]) => void f.plays.push(a), silence: () => void f.silenced++, muted: (s: boolean) => void (f.ducked = s),
      },
    }
  }
  const free: PlaySettings = { ...PLAY_SETTINGS, mode: 'free', speed: 1 }
  const settle = async () => { for (let i = 0; i < 6; i++) await Promise.resolve() }

  it('only starts when it is ready, at the last speed the person asked for', async () => {
    const { s } = assemble()
    const { f, g } = track()
    s.change(recorded, g)
    s.adjust(free)
    void s.begin(free)
    expect(s.read()).toMatchObject({ preparing: true, playing: false })
    s.adjust({ ...free, speed: 0.5 })
    f.ready(true)
    await settle()
    expect([f.asked, s.read().playing]).toEqual([[1, 0.5], false])
    f.ready(true)
    await settle()
    expect(s.read()).toMatchObject({ preparing: false, playing: true })
    expect(f.plays).toHaveLength(1)
    expect(f.plays[0].slice(1)).toEqual([0, recorded.beatTimes[chart.beats]])
  })
  it('leaving before it arrives does not start the song later', async () => {
    const { s } = assemble()
    const { f, g } = track()
    s.change(recorded, g)
    void s.begin(free)
    s.interrupt()
    f.ready(true)
    await settle()
    expect([s.read().playing, s.read().preparing, f.plays.length]).toEqual([false, false, 0])
  })
  it('changing the speed keeps playing until the new one is ready and goes back to the start of the bar', async () => {
    const { s } = assemble()
    const { f, g } = track()
    s.change(recorded, g)
    void s.begin(free)
    f.ready(true)
    await settle()
    advance(s, 7.5)
    s.changeSpeed(0.8)
    expect(s.read()).toMatchObject({ preparing: true, playing: true })
    expect(f.plays).toHaveLength(1)
    f.ready(true)
    await settle()
    expect(f.plays).toHaveLength(2)
    expect(f.plays[1][1]).toBeCloseTo(recorded.beatTimes[4], 6)
    expect(s.read()).toMatchObject({ preparing: false, playing: true })
  })
  it('if it does not open, says what to do and closes the input', async () => {
    const { s, x } = assemble()
    const { f, g } = track()
    s.change(recorded, g)
    void s.begin({ ...free, mode: 'mic' })
    await settle()
    f.fail(new Error('404'))
    await settle()
    expect(s.read().error).toEqual({ t: 'recording' })
    expect(problem(s.read().error!)).toContain('Turn off the Recording button')
    expect([s.read().playing, x.openInputs]).toEqual([false, 0])
  })
})
