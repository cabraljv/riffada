import { describe, expect, it } from 'vitest'
import { pluckSamples } from '../src/audio/engine'
import { BEFORE_AMP, AFTER_AMP, PEDALS as SOURCE } from '../src/audio/pedals'
import { PEDALS, pedalboardOf, PEDALBOARDS } from '../src/data/pedalboards'
import { t } from '../src/i18n'
import { midiToFreq } from '../src/music/theory'

const RATE = 48_000
type Processor = { process(i: Float32Array[][], o: Float32Array[][], p: Record<string, Float32Array>): boolean }
const classes: Record<string, new () => Processor> = {}
// The same text that goes to the audio thread.
new Function('registerProcessor', 'AudioWorkletProcessor', 'sampleRate', SOURCE)((n: string, c: new () => Processor) => (classes[n] = c), class { port = {} }, RATE)

function runThrough(name: string, input: Float32Array, amount: number): Float32Array {
  const node = new classes[name]()
  const output = new Float32Array(input.length - (input.length % 128))
  for (let i = 0; i < output.length; i += 128) node.process([[input.subarray(i, i + 128)]], [[output.subarray(i, i + 128)]], { amount: new Float32Array([amount]) })
  return output
}
const peak = (x: Float32Array) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
const noteTape = (midi: number, vol = 0.6) => pluckSamples(midi, RATE, 2).map((x) => x * vol)

describe('pedals', () => {
  it.each(['compressor', 'wah', 'octave'])('%s does not clip, does not delay and goes quiet in silence', (name) => {
    for (const q of [0, 0.5, 1]) {
      const tape = new Float32Array(RATE * 3)
      tape.set(noteTape(45), RATE * 0.5)
      const s = runThrough(name, tape, q)
      expect(s.every(Number.isFinite)).toBe(true)
      expect(peak(s)).toBeLessThan(1.5)
      expect(peak(s.subarray(0, RATE * 0.5))).toBe(0)
      expect((s.findIndex((v) => Math.abs(v) > 0.01) - RATE * 0.5) / RATE).toBeLessThan(0.002)
      expect(peak(s.subarray(RATE * 2.8))).toBeLessThan(0.001)
    }
  })
  it('the compressor brings the start and the end of the note closer', () => {
    const strength = (x: Float32Array, s: number) => Math.sqrt(x.subarray(s * RATE, (s + 0.1) * RATE).reduce((a, v) => a + v * v, 0))
    const drop = (x: Float32Array) => strength(x, 0.1) / strength(x, 1)
    expect(drop(runThrough('compressor', noteTape(45), 0.8))).toBeLessThan(drop(noteTape(45)) * 0.8)
  })
  // From the low E to the G on the 1st string. The second harmonic of a low string is louder than the note, and the pedal must not follow it.
  it.each([40, 45, 52, 57, 64, 67])('the octaver adds an octave below note %i', (midi) => {
    const tape = noteTape(midi)
    const s = runThrough('octave', tape, 1)
    const added = s.map((v, i) => v - tape[i] * 0.8)
    const hz = midiToFreq(midi)
    const strength = (f: number) => {
      const [a, b] = [Math.cos, Math.sin].map((wave) => added.subarray(9600, 9600 + RATE / 2).reduce((t, v, i) => t + v * wave((2 * Math.PI * f * i) / RATE), 0))
      return Math.hypot(a, b)
    }
    expect(strength(hz / 2)).toBeGreaterThan(strength(hz) * 4)
  })
  it('a processor that was turned off dies', () => {
    const node = new classes.wah() as Processor & { port: { onmessage: () => void } }
    node.port.onmessage()
    expect(node.process([[new Float32Array(128)]], [[new Float32Array(128)]], { amount: new Float32Array([1]) })).toBe(false)
  })
})

describe('ready-made pedalboards', () => {
  it('every pedal of the sound is on the screen, in the order the sound goes through', () => {
    expect(PEDALS).toEqual([...BEFORE_AMP, ...AFTER_AMP])
  })
  it('each one is a different sound and is recognized by what is on', () => {
    for (const p of PEDALBOARDS) expect(pedalboardOf(p.tone, { ...p.pedals })).toBe(p)
    expect(new Set(PEDALBOARDS.map((p) => p.id)).size).toBe(PEDALBOARDS.length)
    expect(new Set(PEDALBOARDS.map((p) => t.sound.pedalboards[p.id].name)).size).toBe(PEDALBOARDS.length)
  })
  it('turn a knob or remove a pedal, and it is no longer the ready-made one', () => {
    const [p] = PEDALBOARDS
    expect(pedalboardOf(p.tone, { ...p.pedals, reverb: 0.9 })).toBeUndefined()
    expect(pedalboardOf(p.tone, {})).toBeUndefined()
  })
  it('whoever saved the settings before the pedals existed keeps the sound they had', () => {
    expect(pedalboardOf('crunch', undefined)).toBeUndefined()
  })
})
