import { voicingFor } from './chords'
import { semitones, leftover, type Tuning } from './tuning'
import { TUNING } from './theory'
import type { Tone } from '../types/sound'

export type Note = { string: number; fret: number; finger: number }
export type Stroke = 'd' | 'u'
export type Technique = 'pm' | 'h' | 'p' | 'b' | 'v' | 's' | 't'
export type ChartEvent = {
  beat: number
  dur: number
  notes: Note[]
  chord?: string
  stroke?: Stroke
  tech?: Technique
}
export type Drums = 'rock' | 'metal' | 'punk' | 'slow' | 'six' | 'waltz' | 'none'
export type Chart = {
  events: ChartEvent[]
  beats: number
  meter: number
  bpm: number
  drums: Drums
  tone: Tone
  /** Semitones each string sounds away from standard tuning: another tuning, a capo. Without this, none. */
  offsets?: number[]
  /**
   * With a recording: the second of it where each beat falls, from the first one to the end. There are `beats + 1` of
   * them.
   */
  beatTimes?: number[]
  kind: 'chords' | 'riff'
}

export type StrumId = 'whole' | 'down4' | 'down8' | 'classic' | 'upDown' | 'breath' | 'gallop' | 'six' | 'waltz'
type Hit = [number, Stroke, Technique?]
export const STRUMS: Record<StrumId, { meter: number; hits: Hit[] }> = {
  whole: { meter: 4, hits: [[0, 'd']] },
  down4: { meter: 4, hits: [[0, 'd'], [1, 'd'], [2, 'd'], [3, 'd']] },
  down8: { meter: 4, hits: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((b) => [b, 'd'] as Hit) },
  classic: { meter: 4, hits: [[0, 'd'], [1, 'd'], [1.5, 'u'], [2.5, 'u'], [3, 'd'], [3.5, 'u']] },
  upDown: { meter: 4, hits: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((b) => [b, b % 1 ? 'u' : 'd'] as Hit) },
  breath: { meter: 4, hits: [[0, 'd'], [1, 'd'], [1.5, 'u'], [2.5, 'u'], [3, 'd']] },
  gallop: { meter: 4, hits: [0, 1, 2, 3].flatMap((b) => [[b, 'd', 'pm'], [b + 0.5, 'd', 'pm'], [b + 0.75, 'u', 'pm']] as Hit[]) },
  six: { meter: 6, hits: [[0, 'd'], [2, 'd'], [3, 'd'], [4, 'u'], [5, 'd']] },
  waltz: { meter: 3, hits: [[0, 'd'], [1, 'd'], [2, 'd']] },
}

export function chordNotes(name: string): Note[] {
  const x = voicingFor(name)
  if (!x) return []
  return x.frets.flatMap((fret, i) => (fret < 0 ? [] : [{ string: i, fret, finger: x.fingers[i] }]))
}

type Opts = { bpm: number; drums?: Drums; tone?: Tone; repeat?: number }

/** "Em | C G | D": each piece is one bar, and two chords in it split the bar. */
export function chordChart(bars: string, strum: StrumId, o: Opts): Chart {
  const { meter, hits } = STRUMS[strum]
  const list = bars.split('|').map((b) => b.trim().split(/\s+/).filter(Boolean)).filter((b) => b.length)
  const all = Array.from({ length: o.repeat ?? 1 }, () => list).flat()
  const events: ChartEvent[] = []
  all.forEach((bar, n) => {
    const chordAt = (b: number) => bar[Math.min(bar.length - 1, Math.floor((b / meter) * bar.length))]
    // A new chord comes in on its own beat. With no stroke there, it would only show up on the next one of the pattern,
    // late.
    const lateChanges = bar.map((_x, i) => (i * meter) / bar.length).filter((b, i) => i > 0 && (hits.length === 1 || bar[i] !== bar[i - 1]) && !hits.some(([h]) => Math.abs(h - b) < 1e-6))
    const hs: Hit[] = lateChanges.length ? [...hits, ...lateChanges.map((b) => [b, 'd'] as Hit)].sort((x, y) => x[0] - y[0]) : hits
    hs.forEach(([b, stroke, tech], i) => {
      const next = i + 1 < hs.length ? hs[i + 1][0] : meter
      const chord = chordAt(b)
      events.push({ beat: n * meter + b, dur: next - b, notes: chordNotes(chord), chord, stroke, ...(tech ? { tech } : {}) })
    })
  })
  return {
    events, beats: all.length * meter, meter, bpm: o.bpm, kind: 'chords',
    drums: o.drums ?? (meter === 6 ? 'six' : meter === 3 ? 'waltz' : 'rock'), tone: o.tone ?? 'crunch',
  }
}

/**
 * A riff as short text. Each item is `string:fret` and can have `:finger`, `+` for notes played together, a technique
 * at the end (`.` palm mute, `h`, `p`, `b` bend, `v` vibrato, `s` slide, `t` tapping) and the length in beats after `*`
 * (0.5 by default). `r` is a rest. `pos` is the fret of the index finger.
 */
export function riff(text: string, o: Opts & { pos?: number; meter?: number }): Chart {
  const events: ChartEvent[] = []
  let beat = 0
  const TECH: Record<string, Technique> = { '.': 'pm', h: 'h', p: 'p', b: 'b', v: 'v', s: 's', t: 't' }
  const tokens = text.split(/\s+/).filter((t) => t && t !== '|')
  for (const token of Array.from({ length: o.repeat ?? 1 }, () => tokens).flat()) {
    const [body, d] = token.split('*')
    const dur = d ? Number(d) : 0.5
    if (body !== 'r') {
      const last = body[body.length - 1]
      const tech = TECH[last]
      const notes = (tech ? body.slice(0, -1) : body).split('+').map((n) => {
        const [s, f, g] = n.split(':').map(Number)
        return { string: 6 - s, fret: f, finger: g ?? (f === 0 ? 0 : Math.min(4, Math.max(1, f - (o.pos ?? 1) + 1))) }
      })
      events.push({ beat, dur, notes, ...(tech ? { tech } : {}) })
    }
    beat += dur
  }
  const meter = o.meter ?? 4
  const beats = Math.ceil(Math.round((beat / meter) * 1000) / 1000) * meter
  return { events, beats, meter, bpm: o.bpm, drums: o.drums ?? 'rock', tone: o.tone ?? 'metal', kind: 'riff' }
}

/**
 * How to judge a guitar that sounds different from the standard one: what is the same on every string goes into the
 * reading rate (a recording read slower sounds lower), and what is left on a single string goes into its fret.
 */
export function earFor(chart: Pick<Chart, 'events' | 'offsets'>): { events: ChartEvent[]; rate: number } {
  if (!chart.offsets) return { events: chart.events, rate: 1 }
  const strings = chart.offsets.map((d, i) => TUNING[i] + d)
  const extra = leftover(strings)
  return {
    rate: rateFor(semitones(strings)),
    events: extra.some(Boolean) ? chart.events.map((e) => ({ ...e, notes: e.notes.map((n) => ({ ...n, fret: n.fret + extra[n.string] })) })) : chart.events,
  }
}
/** Reading the sound at this rate, a guitar `s` semitones off sounds as if it were in standard tuning. */
export const rateFor = (s: number) => 2 ** (-s / 12)

export const noteMidi = (n: Pick<Note, 'string' | 'fret'>) => TUNING[n.string] + n.fret
export const uniqueChordNames = (events: ChartEvent[]) => [...new Set(events.flatMap((e) => (e.chord ? [e.chord] : [])))]
export const uniqueChords = (c: Chart) => uniqueChordNames(c.events)

/** Cuts out bars [from, to) to practice just one section. */
export function sliceChart(c: Chart, from: number, to: number): Chart {
  const a = from * c.meter
  const b = Math.min(c.beats, to * c.meter)
  return {
    ...c,
    beats: b - a,
    ...(c.beatTimes ? { beatTimes: c.beatTimes.slice(a, b + 1) } : {}),
    events: c.events.filter((e) => e.beat >= a - 1e-6 && e.beat < b - 1e-6).map((e) => ({ ...e, beat: e.beat - a, dur: Math.min(e.dur, b - e.beat) })),
  }
}

/** The same chart with other chords in place (a different key or version). */
export const withChords = (chart: Chart, map: Record<string, string>): Chart => ({
  ...chart,
  events: chart.events.map((e) => (e.chord ? { ...e, chord: map[e.chord] ?? e.chord, notes: chordNotes(map[e.chord] ?? e.chord) } : e)),
})

/**
 * The same chart on a guitar in another tuning or with a capo. Chord shapes belong to standard tuning: a string that
 * left it alone (the 6th, in Drop D) stays out of the chord.
 */
export function withTuning(chart: Chart, tuning: Tuning, capo = 0): Chart {
  const offsets = tuning.map((m, i) => m - TUNING[i] + capo)
  if (offsets.every((x) => !x)) return chart
  return { ...chart, offsets, events: chart.events.map((e) => (e.chord ? { ...e, notes: withoutStrings(e.notes, tuning) } : e)) }
}
export const withoutStrings = (notes: Note[], tuning: Tuning) => {
  const extra = leftover(tuning)
  return extra.some(Boolean) ? notes.filter((n) => !extra[n.string]) : notes
}

/**
 * The engine of the blues: on each pair of strings, the low one open and the other going back and forth between frets 2
 * and 4. One bar per pair.
 */
export const bluesShuffle = (pairs: [number, number][]) =>
  pairs.map(([a, b]) => {
    const [x, y] = [`${a}:0+${b}:2:1`, `${a}:0+${b}:4:3`]
    return `${x} ${x} ${y} ${y} ${x} ${x} ${y} ${y}`
  }).join(' ')
