import { beforeEach, describe, expect, it } from 'vitest'
import { songOfFile } from '../dev/align/file'
import { stretch } from '../src/audio/stretch'
import { Transport, type Engine } from '../src/audio/transport'
import { recordingLink, hasRecording } from '../src/data/recordings'
import { SONGS } from '../src/data/songs'
import { chordChart, withChords, sliceChart } from '../src/music/chart'
import { onRecording, sectionsOf } from '../src/music/recorded'
import { secondsAt, beatAt } from '../src/music/clock'
import type { RecordingLink } from '../src/types/recording'

const short = chordChart('G D | Am', 'down4', { bpm: 60, repeat: 2 })
const parts = sectionsOf(short)
/** Links sections in a row; each one says which it is, when it starts and how long each half beat lasts. */
const link = (t: [number, number, number][], seconds: number): RecordingLink => {
  const beats: number[] = []
  const sections: RecordingLink['sections'] = t.map(([section, from, half]) => {
    const n = parts[section].beats
    // During the solo the band keeps the beat, one per second.
    while (beats.length && from - beats.at(-1)! > 1.5) beats.push(beats.at(-1)! + 1)
    if (Math.abs((beats.at(-1) ?? -9) - from) > 1e-6) beats.push(from)
    const a = beats.length - 1
    for (let i = 1; i <= n; i++) beats.push(from + i * 2 * half)
    return [section, a * 2, (a + n) * 2]
  })
  return { file: '', source: '', sha256: '', shift: 0, detune: 0, seconds, coverage: 1, beats, sections }
}

describe('highway as long as the recording', () => {
  // A 4 s intro, one lap, 8 s of solo, another slower lap and an ending.
  const l = link([[0, 4, 0.5], [1, 6, 0.5], [2, 8, 0.5], [0, 20, 0.55], [1, 22.2, 0.55], [2, 24.4, 0.55]], 33)
  const p = onRecording(short, l)
  it('puts each chord at the second it sounds', () => {
    const changes = p.events.filter((e, i) => e.chord !== p.events[i - 1]?.chord || e.beat - p.events[i - 1].beat > 2)
    expect(changes.map((e) => [e.chord, +secondsAt(p, e.beat).toFixed(2)])).toEqual([['G', 4], ['D', 6], ['Am', 8], ['G', 20], ['D', 22.2], ['Am', 24.4]])
  })
  it('whole bars, empty where the sheet does not reach, up to the end of the file', () => {
    expect(p.beats % 4).toBe(0)
    expect(p.beatTimes).toHaveLength(p.beats + 1)
    expect(p.beatTimes!.every((m, i, a) => !i || m > a[i - 1])).toBe(true)
    expect(p.events.filter((e) => e.chord === 'G').every((e) => e.beat % 4 < 2)).toBe(true)
    expect(p.beatTimes![p.beats]).toBeCloseTo(33, 5)
  })
  it('a section to practice takes the right piece of the recording', () => {
    const s = sliceChart(p, 1, 2)
    expect([secondsAt(s, 0), secondsAt(s, s.beats)]).toEqual([secondsAt(p, 4), secondsAt(p, 8)])
  })
  it('a recording that starts in the middle of a bar', () => {
    const q = onRecording(short, link([[1, 0, 0.5], [2, 2, 0.5], [0, 6, 0.5], [1, 8, 0.5]], 10))
    expect(q.events[0]).toMatchObject({ chord: 'D', beat: 2 })
    expect(secondsAt(q, 2)).toBeCloseTo(0, 5)
    expect(q.beatTimes!.every((m, i, a) => !i || m > a[i - 1])).toBe(true)
  })
  it('another version of the song falls in the same places, even when two chords become one', () => {
    const q = onRecording(withChords(short, { D: 'G' }), l, short)
    expect(q.events.map((e) => e.beat)).toEqual(p.events.map((e) => e.beat))
    expect(q.beatTimes).toEqual(p.beatTimes)
  })
  it('a chord that lasts half of what is written gets half the beats, at the tempo of the song', () => {
    const c = chordChart('Em | C', 'down8', { bpm: 120, repeat: 2 })
    // At 120 bpm, each chord lasts 1 s instead of 2.
    const q = onRecording(c, { ...l, beats: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4], sections: [[0, 0, 4], [1, 4, 8], [0, 8, 12], [1, 12, 16]], seconds: 4 })
    expect([q.bpm, q.beats]).toEqual([120, 8])
    expect(q.events.filter((e, i) => e.chord !== q.events[i - 1]?.chord).map((e) => [e.chord, e.beat])).toEqual([['Em', 0], ['C', 2], ['Em', 4], ['C', 6]])
    expect(q.events).toHaveLength(16)
  })
  it('goes back and forth between beat and second, in the count-in and in the second lap too', () => {
    for (const t of [-4, 0, 3.3, 17.25, p.beats, p.beats + 5.5]) expect(beatAt(p, secondsAt(p, t))).toBeCloseTo(t, 6)
  })
})

it('in every built-in song, each chord is strummed the moment it comes in', () => {
  for (const { id, chart: c } of SONGS) {
    if (c.kind !== 'chords') continue
    let beat = 0
    for (const t of sectionsOf(c)) {
      expect(c.events.find((e) => Math.abs(e.beat - beat) < 1e-6)?.chord, `${id}, beat ${beat}`).toBe(t.chord)
      beat += t.beats
    }
  }
})

describe('player with a recording', () => {
  const audio = { now: 0, clicks: [] as number[] }
  const sound: Engine = { get now() { return audio.now }, tone: 'clean', start: () => null as never, click: (at) => void audio.clicks.push(at), drum() {}, strum() {}, silence() {} }
  beforeEach(() => void Object.assign(audio, { now: 0, clicks: [] }))
  const p = onRecording(short, link([[0, 0, 0.5], [1, 2, 0.5], [2, 4, 0.6]], 8.8))
  const open = (o: Partial<Transport['o']> = {}) => {
    const strokes: number[][] = []
    const t = new Transport({ chart: p, speed: 1, loop: false, guide: false, drums: false, click: true, onEnd: () => {}, recording: { play: (...a) => void strokes.push(a), silence: () => {} }, ...o }, sound)
    const advance = (to: number) => { for (; audio.now < to; audio.now += 0.05) (t as unknown as { tick: () => void }).tick() }
    return { t, strokes, advance }
  }
  it('starts the recording at the end of the count-in, at the right second, and the click follows its beats', () => {
    const { t, strokes, advance } = open({ speed: 0.5 })
    t.play(4)
    const [at, sec, duration] = strokes[0]
    expect(at).toBeCloseTo(t.timeOf(4), 6)
    expect([sec, +duration.toFixed(4)]).toEqual([4, 4.8])
    advance(at + 3)
    // 1.2 s per beat in the recording, at half speed.
    expect(audio.clicks.filter((c) => c > at - 0.01).slice(0, 2).map((c) => +(c - at).toFixed(3))).toEqual([0, 2.4])
    t.stop()
  })
  it('the count-in runs at the tempo of the song, even when starting after an uneven section', () => {
    // The bar before beat 8 goes by in half a second.
    const skew = { ...p, beatTimes: [...p.beatTimes!.slice(0, 5), 4.1, 4.2, 4.3, 4.5, ...[1, 2, 3, 4].map((k) => 4.5 + k)], beats: 12, bpm: 60 }
    const { t } = open({ chart: skew })
    t.play(8)
    expect([4, 5, 6, 7, 8].map((b) => +(t.timeOf(b) - t.timeOf(4)).toFixed(6))).toEqual([0, 1, 2, 3, 4])
    audio.now = t.timeOf(6.5)
    expect(t.beat).toBeCloseTo(6.5, 6)
    audio.now = t.timeOf(9.5)
    expect(t.beat).toBeCloseTo(9.5, 6)
    t.stop()
  })
  it('from the top, what the recording has before the first bar sounds during the count-in', () => {
    const c = onRecording(short, link([[0, 1.28, 0.5], [1, 3.28, 0.5], [2, 5.28, 0.5]], 9.28))
    expect(c.beatTimes![0]).toBeCloseTo(1.28, 6)
    const { t, strokes } = open({ chart: c })
    t.play(0)
    expect(strokes[0][1]).toBeCloseTo(0, 6)
    expect(t.timeOf(0) - strokes[0][0]).toBeCloseTo(1.28, 6)
    t.stop()
  })
  it('on a loop, the recording starts over together with the highway', () => {
    const { t, strokes, advance } = open({ loop: true })
    t.play(0)
    advance(t.timeOf(p.beats) + 0.5)
    expect(strokes).toHaveLength(2)
    expect(strokes[1][0]).toBeCloseTo(t.timeOf(p.beats), 6)
    expect(strokes[1][1]).toBe(p.beatTimes![0])
    t.stop()
  })
})

describe('stretch', () => {
  const rate = 22050
  /** One click per second over an A. */
  const x = Float32Array.from({ length: rate * 6 }, (_, i) => Math.sin((2 * Math.PI * 220 * i) / rate) * 0.2 + (i % rate < 40 && i > 100 ? 0.8 : 0))
  it.each([1.25, 2, 0.8])('at %s times, it lasts as expected, the attacks fall in place and the note is the same', (f) => {
    const [y] = stretch([x], f, rate)
    expect(y.length / x.length).toBeCloseTo(f, 3)
    for (const s of [1, 2, 3, 4]) {
      const c = Math.round(s * f * rate)
      let peak = c - 1500
      for (let i = c - 1500; i < c + 1500; i++) if (Math.abs(y[i]) > Math.abs(y[peak])) peak = i
      expect(Math.abs(peak - c) / rate).toBeLessThan(0.025)
    }
    let cycles = 0
    const [a, b] = [Math.round(1.2 * f * rate), Math.round(1.8 * f * rate)]
    for (let i = a; i < b; i++) if (y[i - 1] < 0 && y[i] >= 0) cycles++
    expect(cycles / ((b - a) / rate)).toBeCloseTo(220, -1)
  })
})

// Real file names, so the Brazilian songs keep their titles and accents.
describe('which song a file is', () => {
  it.each([
    ["Bob Dylan - Knockin' On Heaven's Door (Official Audio).opus", 'heavens-door'], ['Que Pais É Este.opus', 'que-pais'], ['Será.opus', 'sera'],
    ['Mozart - Rondo Alla Turca (Turkish March).opus', 'turkish-march'], ['Where Did You Sleep Last Night？.opus', 'in-the-pines'], ['CAPITAL INICIAL ｜ NATASHA - ACÚSTICO MTV.opus', 'natasha'],
    ['Pais E Filhos.opus', 'pais-e-filhos'], ['Tim Maia - Você.mp3', undefined],
  ])('%s', (name, id) => expect(songOfFile(name)?.id).toBe(id))
  it('every title leads to its own song', () => {
    for (const s of SONGS) expect(songOfFile(`${s.artist} - ${s.title}.mp3`)?.id).toBe(s.id)
  })
})

describe('saved links', () => {
  /** Recordings already on the server when the song ids changed. */
  const OLD_FILES: Record<string, string> = { 'silent-night': 'noite-feliz', 'rising-sun': 'sol-nascente' }
  it('each one belongs to a song that exists, with sections and beats that exist, and gives a whole highway', async () => {
    const ids = SONGS.map((s) => s.id).filter(hasRecording)
    expect(ids.length).toBeGreaterThan(30)
    for (const id of ids) {
      const { chart } = SONGS.find((s) => s.id === id)!
      const l = (await recordingLink(id))!
      const n = sectionsOf(chart).length
      expect(l.file).toMatch(new RegExp(`^${OLD_FILES[id] ?? id}\\.(opus|m4a|mp3|ogg)$`))
      expect(l.sections.every(([t, a, b]) => t < n && a >= 0 && b > a && b <= (l.beats.length - 1) * 2), id).toBe(true)
      const p = onRecording(chart, l)
      expect(p.beatTimes, id).toHaveLength(p.beats + 1)
      expect(p.beatTimes!.every((m, i, a) => !i || m > a[i - 1]), id).toBe(true)
      // The highway cannot race or stall in the empty bars.
      const step = 60 / p.bpm
      const rhythm = p.beatTimes!.slice(1).map((m, i) => step / (m - p.beatTimes![i]))
      expect(Math.max(...rhythm), id).toBeLessThan(2)
      expect(Math.min(...rhythm), id).toBeGreaterThan(0.45)
      // Nobody keeps up with a strum at twice the speed of the song.
      if (chart.kind === 'chords') expect(p.bpm / chart.bpm, id).toBeLessThan(1.6)
    }
  })
})
