import { describe, expect, it } from 'vitest'
import { OnsetDetector } from '../src/audio/detect'
import { pluckSamples } from '../src/audio/engine'
import { Judge, ONSET_BACK, matches, worstSpot, type Outcome } from '../src/audio/judge'
import { chordChart, noteMidi, riff, sliceChart, type Chart, type ChartEvent } from '../src/music/chart'
import { explain } from '../src/ui/content'

const RATE = 48000
type Fault = (e: ChartEvent, i: number) => { shift?: number; fret?: number; skip?: boolean }
type Opts = { bpm?: number; drive?: number; delay?: number; noise?: number; guess?: number; fault?: Fault }

/** Records a guitarist playing the chart and sends the tape through the same path as the app, frame by frame. */
function perform(c: Chart, o: Opts = {}) {
  const spb = 60 / (o.bpm ?? c.bpm)
  const lead = 0.5
  const len = Math.ceil((lead + c.beats * spb + 1) * RATE)
  const tape = new Float32Array(len)
  const stops: { string: number; at: number }[] = []
  c.events.forEach((e, i) => {
    const f = o.fault?.(e, i) ?? {}
    if (f.skip) return
    const at = Math.round((lead + e.beat * spb + (o.delay ?? 0) + (f.shift ?? 0)) * RATE)
    e.notes.forEach((n, k) => stops.push({ string: n.string, at: at + k * 480 }))
  })
  const until = (string: number, at: number) => Math.min(...stops.filter((s) => s.string === string && s.at > at).map((s) => s.at), len)
  c.events.forEach((e, i) => {
    const f = o.fault?.(e, i) ?? {}
    if (f.skip) return
    const at = Math.round((lead + e.beat * spb + (o.delay ?? 0) + (f.shift ?? 0)) * RATE)
    e.notes.forEach((n, k) => {
      const s = pluckSamples(noteMidi(n) + (f.fret ?? 0), RATE, 2.5)
      const from = at + k * 480
      const end = until(n.string, from)
      const decay = e.tech === 'pm' ? 0.09 : Infinity
      for (let j = 0; j < s.length && from + j < end; j++) tape[from + j] += (s[j] * Math.exp(-j / RATE / decay)) / Math.sqrt(e.notes.length)
    })
  })
  let seed = 3
  for (let i = 0; i < len; i++) {
    seed = (seed * 16807) % 2147483647
    const hiss = ((seed / 2147483647) * 2 - 1) * (o.noise ?? 0.0015)
    tape[i] = o.drive ? Math.tanh((tape[i] + hiss) * o.drive) * 0.5 : tape[i] * 0.4 + hiss
  }
  const outcomes: Outcome[] = []
  const judge = new Judge(c.events, (i) => lead + c.events[i].beat * spb, (i, r) => (outcomes[i] = r), o.guess)
  const ear = new OnsetDetector()
  let hits = 0
  const hop = 1024
  for (let end = 8192; end < len; end += hop) {
    const at = end / RATE
    if (ear.feed(tape.subarray(end - 1024, end), at)) {
      hits++
      judge.onset(at - ONSET_BACK)
    }
    judge.hear(tape.subarray(end - 8192, end), RATE, at)
    judge.expire(at, 0.42)
  }
  judge.expire(Infinity)
  return { judge, outcomes, hits, good: outcomes.filter((x) => x.v !== 'miss').length / outcomes.length }
}

const melody = riff('6:0*1 6:3*1 5:2*1 4:2*1 3:0*1 2:1*1 1:0*1 1:3*1 1:3*1 1:0*1 2:3*1 2:1*1', { bpm: 100 })
const mountain = riff('6:0 6:2 6:3 5:0 5:2 6:3 5:2*1 5:1 6:2 5:1*1 5:0 6:1 5:0*1 6:0 6:2 6:3 5:0 5:2 6:3 5:2 4:2 4:0 5:2 6:3 5:2 4:0*2', { bpm: 92 })
const chords = chordChart('Em | G | D | C | Am | E', 'down4', { bpm: 90 })

describe('judge: playing right', () => {
  it('clean riff', () => expect(perform(melody).good).toBe(1))
  it('riff with heavy distortion', () => expect(perform(melody, { drive: 14 }).good).toBeGreaterThanOrEqual(0.9))
  it('repeated low strings right at the start, with hiss before the first note', () => {
    const low = riff('6:0 6:1 5:2 6:0 6:0 6:3 5:0 5:0 6:0 6:0 6:0 5:2', { bpm: 90, repeat: 2 })
    expect(perform(low).good).toBe(1)
    expect(perform(low, { noise: 0.003 }).good).toBeGreaterThanOrEqual(0.95)
  })
  it('two strings together after an open low string', () => {
    const doubles = riff('6:0. 6:0. 5:2+4:4 6:0. 6:0. 5:3+4:5 6:0. 6:0. 5:5+4:7 5:2+4:4 5:2+4:4 5:2+4:4', { bpm: 90, repeat: 2, pos: 2 })
    expect(perform(doubles).good).toBe(1)
    // The wrong one does not get credit from the right one that comes right after it.
    const r = perform(doubles, { fault: (_, i) => (i % 3 === 1 ? { fret: 1 } : {}) })
    expect(r.outcomes.map((x) => x.v === 'miss')).toEqual(doubles.events.map((_, i) => i % 3 === 1))
  })
  it('riff in eighth notes', () => expect(perform(mountain).good).toBeGreaterThanOrEqual(0.95))
  it('strummed chords', () => expect(perform(chords).good).toBeGreaterThanOrEqual(0.9))
  it('the same note repeated counts stroke by stroke', () => {
    const c = riff('6:0*1 6:0*1 6:0*1 6:0*1 6:0 6:0 6:0 6:0', { bpm: 90 })
    expect(perform(c).good).toBeGreaterThanOrEqual(0.85)
    const muted = riff('6:0. 6:0. 6:0. 6:0. 6:0. 6:0. 6:0. 6:0.', { bpm: 90 })
    expect(perform(muted).good).toBeGreaterThanOrEqual(0.85)
  })
  it('a wrong guess of the delay corrects itself in a few notes', () => {
    for (const x of [{ guess: 0.33 }, { delay: 0.36 }]) {
      const { outcomes } = perform(melody, x)
      expect(outcomes.slice(7).every((o) => o.v !== 'miss'), JSON.stringify([x, outcomes])).toBe(true)
    }
  })
  it('a device with a constant delay is compensated', () => expect(perform(melody, { delay: 0.11 }).good).toBe(1))
})

describe('judge: playing wrong', () => {
  it('a wrong note at the right time is a miss, and it says what sounded', () => {
    const { good, outcomes } = perform(melody, { fault: () => ({ fret: 1 }) })
    expect(good).toBe(0)
    expect(outcomes[0]).toMatchObject({ v: 'miss', reason: 'note', heardAs: 'F' })
  })
  it('points only at the note that failed', () => {
    const { outcomes } = perform(melody, { fault: (_e, i) => (i === 3 ? { fret: -2 } : i === 6 ? { skip: true } : {}) })
    expect(outcomes.flatMap((o, i) => (o.v === 'miss' ? [[i, o.reason]] : []))).toEqual([[3, 'note'], [6, 'silence']])
    expect(outcomes[3].heardAs).toBe('D')
  })
  it('tells early from late', () => {
    const { outcomes } = perform(melody, { fault: (_e, i) => (i === 4 ? { shift: 0.13 } : i === 8 ? { shift: -0.13 } : {}) })
    expect(outcomes[4].reason).toBe('late')
    expect(outcomes[8].reason).toBe('early')
  })
  it('a swapped chord is a miss, and it says which one sounded', () => {
    const played = chordChart('Em | G | Em | C | Am | E', 'down4', { bpm: 90 })
    const swap = { ...chords, events: chords.events.map((e, i) => ({ ...e, notes: played.events[i].notes })) }
    const { outcomes } = perform(swap)
    const third = outcomes.slice(8, 12)
    expect(third.filter((o) => o.v === 'miss').length).toBeGreaterThanOrEqual(3)
    expect(third.some((o) => o.heardAs === 'Em')).toBe(true)
  })
  it('playing nothing scores nothing, not even with amp hiss', () => {
    const r = perform(melody, { noise: 0.004, fault: () => ({ skip: true }) })
    expect(r.good).toBe(0)
    expect(r.hits).toBeLessThanOrEqual(1)
    expect(r.outcomes.every((o) => o.reason === 'silence')).toBe(true)
  })
})

describe('judge: the rest', () => {
  it('when tapping, each event counts once and the combo resets on a miss', () => {
    const j = new Judge(melody.events, (i) => i, () => {})
    j.tap(0.01)
    j.tap(0.02)
    j.tap(1.12)
    expect(j.tally).toMatchObject({ perfect: 1, good: 1, combo: 2 })
    j.expire(2.5)
    expect(j.tally).toMatchObject({ miss: 1, combo: 0, best: 2 })
  })
  it('a power chord is recognized', () => {
    const [e] = riff('6:3:1+5:5:3+4:5:4*2', { bpm: 90 }).events
    const parts = e.notes.map((n) => pluckSamples(noteMidi(n), RATE, 1))
    expect(matches(e, Float32Array.from({ length: 8192 }, (_, i) => parts.reduce((s, p) => s + p[400 + i], 0) / 3), RATE)).toBe(true)
  })
  it('finds the worst spot and cuts it out to practice', () => {
    const bad: Outcome[] = mountain.events.map((e) => ({ v: e.beat >= 8 && e.beat < 12 ? 'miss' : 'perfect' }))
    const spot = worstSpot(mountain.events, bad, 4, mountain.beats / 4)!
    expect(spot.from <= 2 && spot.to > 2).toBe(true)
    const cut = sliceChart(mountain, spot.from, spot.to)
    expect(cut.beats).toBe(8)
    expect(cut.events[0].beat).toBe(0)
    expect(worstSpot(mountain.events, [], 4, 4)).toBeNull()
  })
  it('hand noise ahead of time does not take the place of the right note', () => {
    const c = riff('1:0*1 1:0*1 1:1*1 1:3*1', { bpm: 80 })
    const spb = 60 / 80
    const tape = new Float32Array(Math.ceil((1.5 + 4 * spb) * RATE))
    const put = (midi: number, at: number, duration: number, vol: number) => {
      const s = pluckSamples(midi, RATE, 1)
      for (let j = 0; j < duration * RATE; j++) tape[Math.round(at * RATE) + j] += s[j] * vol * Math.min(1, (duration * RATE - j) / 200)
    }
    c.events.forEach((e, i) => {
      // The finger leaves fret 2 and snaps the string well before the next note, as in the recording of a real guitar.
      if (i === 1) put(66, 0.5 + e.beat * spb - 0.23, 0.13, 0.25)
      put(noteMidi(e.notes[0]), 0.5 + e.beat * spb, i === 0 ? spb - 0.24 : spb - 0.02, 0.4)
    })
    const out: Outcome[] = []
    const j = new Judge(c.events, (i) => 0.5 + c.events[i].beat * spb, (i, o) => (out[i] = o))
    const ear = new OnsetDetector()
    const hits: number[] = []
    for (let end = 8192; end < tape.length; end += 1024) {
      const at = end / RATE
      if (ear.feed(tape.subarray(end - 1024, end), at)) { hits.push(at); j.onset(at - ONSET_BACK) }
      j.hear(tape.subarray(end - 8192, end), RATE, at)
      j.expire(at, 0.42)
    }
    expect(hits.length).toBe(5)
    expect(out.map((o) => o.v)).not.toContain('miss')
  })
  it('explains it in words', () => {
    expect(explain({ v: 'miss', reason: 'note', heardAs: 'F' }, melody.events[0])).toEqual({ title: 'Heard F', text: 'That was fret 1, it was the open string' })
    expect(explain({ v: 'miss', reason: 'silence' }, chords.events[0])).toEqual({ title: 'Not heard', text: 'It was Em' })
  })
})
