import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { NoteEar, OnsetDetector } from '../src/audio/detect'
import { Judge, ONSET_BACK } from '../src/audio/judge'
import { PEDALS } from '../src/audio/pedals'
import { whatSounded } from '../src/audio/tuner-ear'
import { noteMidi, type ChartEvent } from '../src/music/chart'
import { midiToFreq, noteName } from '../src/music/theory'
import { listenTo, RATE } from './guitarist'

/*
 * A real electric guitar, recorded straight from the cable: see tests/real/README.md. The limits are what the app
 * manages today, with little slack. If one falls, the ear got worse for people who play, even if the synthetic string
 * still passes.
 */
type Stroke = { at: number; notes: { string: number; fret: number }[] }
function load(name: string) {
  const b = readFileSync(new URL(`real/${name}.wav`, import.meta.url))
  const sound = Float32Array.from({ length: (b.length - 44) / 2 }, (_, i) => b.readInt16LE(44 + i * 2) / 32768)
  const strokes = JSON.parse(readFileSync(new URL(`real/${name}.json`, import.meta.url), 'utf8')) as Stroke[]
  return { sound, strokes }
}
const [notes, chords, scale, fingerpicking] = ['notes', 'chords', 'scale', 'fingerpicking'].map(load)

/** The app asks for `ask(stroke)` and hears what the musician played. */
function judge({ sound, strokes }: ReturnType<typeof load>, ask: (b: Stroke, i: number) => Partial<ChartEvent> = () => ({})) {
  const events = strokes.map((b, i): ChartEvent => ({ beat: i, dur: 1, notes: b.notes.map((n) => ({ ...n, finger: 0 })), ...ask(b, i) }))
  const j = new Judge(events, (i) => strokes[i].at, () => {})
  listenTo(sound, (f) => {
    if (f.onset) j.onset(f.at - ONSET_BACK)
    j.hear(f.samples, f.rate, f.at)
    j.expire(f.at, 0.42)
  })
  j.expire(Infinity)
  const { perfect, good, partial, miss } = j.tally
  const n = events.length
  return { right: (perfect + good) / n, partial: partial / n, wrong: miss / n }
}
const move = (frets: number, which = -1) => (b: Stroke) => ({ notes: b.notes.map((n, k) => ({ ...n, fret: n.fret + (which < 0 || k === which ? frets : 0), finger: 0 })) })
/** Root of the major triad, in any inversion. */
const root = (b: Stroke) => {
  const tones = new Set(b.notes.map((n) => noteMidi(n) % 12))
  return [...tones].find((r) => tones.has((r + 4) % 12) && tones.has((r + 7) % 12))!
}
const named = (up: number) => (b: Stroke) => ({ chord: noteName(60 + ((root(b) + up) % 12)) })

describe('real guitar: one note at a time', () => {
  it('recognizes all of them, on every string and from one end of the neck to the other', () => {
    expect(judge(notes)).toEqual({ right: 1, partial: 0, wrong: 0 })
  })
  it.each([-2, -1, 1, 2, 5, 7])('does not accept the note %i frets away', (frets) => {
    expect(judge(notes, move(frets)).right).toBe(0)
  })
  it('measures the right octave, even on the highest frets', () => {
    for (const b of notes.strokes) {
      const end = Math.round((b.at + 0.35) * RATE)
      const target = noteMidi(b.notes[0])
      expect(whatSounded({ samples: notes.sound.subarray(end - 8192, end), rate: RATE }, 0), `string ${6 - b.notes[0].string}, fret ${b.notes[0].fret}`).toEqual({ midi: target, exact: true })
    }
  })
  it('the lessons that listen to one note accept the right one and refuse its neighbor', () => {
    for (const b of notes.strokes) for (const frets of [0, 1]) {
      const ear = new NoteEar()
      const from = Math.round((b.at - 0.35) * RATE)
      let heard: boolean | null = null
      listenTo(notes.sound.subarray(Math.max(0, from), from + RATE * 0.85), (f) => {
        heard ??= ear.feed(f, noteMidi(b.notes[0]) + frets)?.ok ?? null
      })
      expect(heard, `string ${6 - b.notes[0].string}, fret ${b.notes[0].fret}`).toBe(frets === 0)
    }
  })
  it('mains hum does not get in the way', () => {
    const dirty = notes.sound.map((v, i) => v + 0.003 * Math.sin((2 * Math.PI * 60 * i) / RATE) + 0.001 * Math.sin((2 * Math.PI * 180 * i) / RATE))
    expect(judge({ ...notes, sound: dirty }).right).toBe(1)
  })
})

describe('real guitar: chords', () => {
  it('recognizes all of them, by name and by notes', () => {
    expect(judge(chords).right).toBe(1)
    expect(judge(chords, named(0)).right).toBe(1)
  })
  it('does not say a string failed when the chord is right, even strummed slowly', () => {
    expect(judge(chords).partial).toBe(0)
    expect(judge(chords, named(0)).partial).toBe(0)
  })
  it('the wrong chord never passes', () => {
    for (const up of [1, 2, 5, 7]) expect(judge(chords, named(up)).right, `${up} semitones above`).toBe(0)
  })
  it('one finger a fret off hardly ever passes as right', () => {
    const passed = [0, 1, 2].flatMap((q) => [-1, 1].map((d) => judge(chords, move(d, q)))).map((r) => 1 - r.wrong - r.partial)
    expect(passed.reduce((a, b) => a + b, 0) / passed.length).toBeLessThan(0.1)
  })
})

describe('real guitar: playing', () => {
  it('scale: follows note by note', () => expect(judge(scale).right).toBe(1))
  it('fingerpicking with the strings ringing together', () => {
    expect(judge(fingerpicking).right).toBeGreaterThanOrEqual(0.7)
    expect(judge(fingerpicking, move(1)).right).toBeLessThan(0.1)
  })
  it('each note is a single stroke, and a dying string does not become another one', () => {
    const ear = new OnsetDetector()
    const heard: number[] = []
    for (let i = 1024; i < notes.sound.length; i += 1024) if (ear.feed(notes.sound.subarray(i - 1024, i), i / RATE)) heard.push(i / RATE)
    // Outside this window is the seam between one clip and the next, which does not exist on a guitar.
    const times = notes.strokes.map((b) => heard.filter((t) => t > b.at - 0.1 && t < b.at + 0.45).length)
    expect(Math.min(...times)).toBe(1)
    // One of them, at fret 19 of the 5th string, still counts twice.
    expect(times.filter((n) => n > 1).length).toBeLessThanOrEqual(1)
  })
})

describe('real guitar: pedals', () => {
  it('the octave pedal follows the note on all six strings', () => {
    let Octave!: new () => { process(i: Float32Array[][], o: Float32Array[][], p: { amount: number[] }): boolean }
    new Function('registerProcessor', 'AudioWorkletProcessor', 'sampleRate', PEDALS)((n: string, c: typeof Octave) => n === 'octave' && (Octave = c), class { port = {} }, RATE)
    const follows = notes.strokes.filter((b) => {
      const pedal = new Octave()
      const from = Math.round((b.at - 0.1) * RATE)
      const input = notes.sound.subarray(from, from + 128 * 210)
      const output = new Float32Array(input.length)
      for (let i = 0; i < input.length; i += 128) pedal.process([[input.subarray(i, i + 128)]], [[output.subarray(i, i + 128)]], { amount: [1] })
      const strength = (hz: number) => {
        const [a, c] = [Math.cos, Math.sin].map((wave) => output.subarray(12_000).reduce((t, v, i) => t + (v - input[i + 12_000] * 0.8) * wave((2 * Math.PI * hz * i) / RATE), 0))
        return Math.hypot(a, c)
      }
      const hz = midiToFreq(noteMidi(b.notes[0]))
      return strength(hz / 2) > strength(hz) * 2
    })
    expect(follows.length / notes.strokes.length).toBeGreaterThanOrEqual(0.95)
  })
})
