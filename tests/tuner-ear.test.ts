import { describe, expect, it } from 'vitest'
import { TunerEar, centsTo, isHarmonic, whatSounded, hearString, type Reading } from '../src/audio/tuner-ear'
import { OnsetDetector } from '../src/audio/detect'
import { pluckSamples } from '../src/audio/engine'
import { midiToFreq, TUNING } from '../src/music/theory'
import { RATE } from './guitarist'

/** Plays notes in a row (pitch in semitones, with a fraction) and feeds them to the tuner like the audio input does. */
function playStrings(a: TunerEar, notes: number[], { vol = 0.3, duration = 2.9, hiss = 0.0004 } = {}) {
  const step = Math.round(duration * RATE)
  const tape = new Float32Array(notes.length * step + 8192)
  notes.forEach((m, k) => {
    const s = pluckSamples(m, RATE, 4)
    // The string keeps ringing, weaker, until the next one takes over.
    for (let i = 0; i < s.length && 8192 + k * step + i < tape.length; i++) tape[8192 + k * step + i] += s[i] * vol * (i < step ? 1 : Math.exp(-(i - step) / 4000))
  })
  let seed = 5
  for (let i = 0; i < tape.length; i++) tape[i] += (((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1) * hiss
  const ear = new OnsetDetector()
  const t0 = clock
  const readings: Reading[] = []
  for (let end = 8192; end <= tape.length; end += 1024) {
    const at = t0 + end / RATE
    readings.push(a.hear({ samples: tape.subarray(end - 8192, end), rate: RATE, onset: ear.feed(tape.subarray(end - 1024, end), at), at }))
    clock = at
  }
  return readings
}
let clock = 0

describe('pitch of the string', () => {
  it('gets the six strings right, in and out of tune, within 2 cents', () => {
    for (const midi of TUNING) for (const off of [-0.9, -0.12, 0, 0.07, 0.6]) {
      const sound = hearString(pluckSamples(midi + off, RATE, 1).slice(12000, 20192), RATE)
      expect(sound, `${midi + off}`).not.toBeNull()
      expect(Math.abs(centsTo(sound!.freq, midi) - off * 100), `${midi + off}`).toBeLessThan(2)
    }
  })
  it('hears a quiet guitar on a card with a DC offset', () => {
    const s = pluckSamples(40, RATE, 1).slice(12000, 20192).map((v) => v * 0.02 + 0.05)
    expect(Math.abs(centsTo(hearString(s, RATE)!.freq, 40))).toBeLessThan(3)
  })
  it('silence and hiss do not become a note', () => {
    expect(hearString(new Float32Array(8192), RATE)).toBeNull()
    expect(hearString(Float32Array.from({ length: 8192 }, (_, i) => Math.sin(i * i * 12.9898) * 0.05), RATE)).toBeNull()
  })
  it('gives the right note and octave even when the guess is a harmonic', () => {
    const f = { samples: pluckSamples(42, RATE, 1).slice(6000, 14192), rate: RATE }
    expect(whatSounded(f, 61)).toEqual({ midi: 42, exact: true })
    expect(whatSounded({ samples: new Float32Array(8192), rate: RATE }, 61)).toEqual({ midi: 61, exact: false })
  })
  it('the 5th string fading out does not become the 1st', () => {
    const t = (f: number, g: number) => Float32Array.from({ length: 8192 }, (_, i) => g * Math.sin((2 * Math.PI * f * i) / RATE))
    const fading = t(330, 0.05).map((v, i) => v + 0.008 * Math.sin((2 * Math.PI * 110 * i) / RATE))
    expect(isHarmonic(fading, RATE, 330)).toBe(true)
    expect(isHarmonic(pluckSamples(64, RATE, 1).slice(12000, 20192), RATE, midiToFreq(64))).toBe(false)
  })
  it('the harmonic at fret 12 counts as the open string', () => expect(centsTo(164.81, 40)).toBeCloseTo(0, 0))
})

describe('guided tuner', () => {
  it('goes through the six strings by itself, asks for a check and finishes', () => {
    const a = new TunerEar()
    TUNING.forEach((m, i) => {
      expect(a.state).toMatchObject({ phase: 'tune', string: i })
      playStrings(a, [m])
    })
    expect(a.state).toMatchObject({ phase: 'check', string: 0, meter: false })
    playStrings(a, TUNING, { duration: 0.8 })
    expect(a.state.phase).toBe('ready')
  })
  it('stays on the string that is out of tune and says which way to go', () => {
    const a = new TunerEar()
    playStrings(a, [39.8])
    expect(a.state).toMatchObject({ string: 0, inTune: false })
    expect(a.state.cents).toBeLessThan(-15)
    playStrings(a, [40.15])
    expect(a.state.cents).toBeGreaterThan(10)
    expect(a.state.string).toBe(0)
  })
  it('follows the hand: playing another string that is missing goes to it', () => {
    const a = new TunerEar()
    playStrings(a, [50], { duration: 3.6 })
    expect(a.state.done).toEqual([false, false, true, false, false, false])
  })
  it('playing a finished string again says it is done, without asking to tighten the current one', () => {
    const a = new TunerEar()
    playStrings(a, [40])
    playStrings(a, [40.1], { duration: 1 })
    expect(a.state).toMatchObject({ string: 1, meter: true, ready: 0, cents: null })
    playStrings(a, [44.7], { duration: 1 })
    expect(a.state).toMatchObject({ string: 1, ready: null })
    expect(a.state.cents).toBeLessThan(-20)
  })
  it('does not pass while the note is sliding, and shows the string as done before moving to the next', () => {
    const a = new TunerEar()
    // A real string: it starts sharp and drops, crossing the right spot without stopping on it.
    const n = Math.round(RATE * 1.4)
    const tape = new Float32Array(n + 8192)
    let phase = 0
    for (let i = 0; i < n; i++) {
      phase += (midiToFreq(40 + 0.12 - (0.3 * i) / n) * 2 * Math.PI) / RATE
      tape[8192 + i] = 0.2 * (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.3 * Math.sin(3 * phase))
    }
    for (let end = 8192; end <= tape.length; end += 1024) a.hear({ samples: tape.subarray(end - 8192, end), rate: RATE, onset: end === 9216, at: (clock += 1024 / RATE) })
    expect(a.state).toMatchObject({ string: 0, passed: false })
    const readings = playStrings(a, [40], { duration: 3.4 })
    const when = (f: (l: Reading) => boolean) => (readings.findIndex(f) * 1024) / RATE
    expect(when((l) => l.passed)).toBeGreaterThan(1.2)
    expect(when((l) => l.string === 1) - when((l) => l.passed)).toBeGreaterThan(1)
  })
  it('checks in any order and accepts a string that is still settling', () => {
    const a = new TunerEar()
    TUNING.forEach((m) => playStrings(a, [m]))
    playStrings(a, [50.1, 59.12, 40.1, 45.12, 64, 55.1], { duration: 0.8 })
    expect(a.state.phase).toBe('ready')
  })
  it('the string just tuned, still ringing, does not show up as the next one out of tune', () => {
    const a = new TunerEar()
    const after = playStrings(a, [40], { duration: 3.4 }).filter((l) => l.string === 1)
    expect(after.length).toBeGreaterThan(5)
    expect(after.every((l) => l.cents === null)).toBe(true)
  })
  it('in the check, a string that drifted goes back to the meter and then moves on', () => {
    const a = new TunerEar()
    TUNING.forEach((m) => playStrings(a, [m]))
    playStrings(a, [40, 44.8])
    expect(a.state).toMatchObject({ phase: 'check', string: 1, meter: true })
    playStrings(a, [45])
    expect(a.state).toMatchObject({ string: 2, meter: false })
  })
  it('picking a string goes only to it, and then back to the ones that are missing', () => {
    const a = new TunerEar()
    a.pick(3)
    playStrings(a, [55])
    expect(a.state).toMatchObject({ phase: 'tune', string: 4 })
    expect(a.state.done[3]).toBe(true)
  })
  it('mains hum is not a string out of tune', () => {
    const a = new TunerEar()
    const tape = Float32Array.from({ length: RATE * 2 }, (_, i) => 0.0012 * Math.sin((2 * Math.PI * 60 * i) / RATE) + 0.0005 * Math.sin((2 * Math.PI * 180 * i) / RATE))
    for (let end = 8192; end < tape.length; end += 1024) a.hear({ samples: tape.subarray(end - 8192, end), rate: RATE, onset: false, at: (clock += 1024 / RATE) })
    expect(a.state.cents).toBeNull()
    playStrings(a, [40])
    expect(a.state.string).toBe(1)
  })
  it('does not hear the reference note the app itself plays', () => {
    const a = new TunerEar()
    a.ignoreUntil(clock + 5)
    playStrings(a, [40])
    expect(a.state).toMatchObject({ string: 0, cents: null })
  })
})
