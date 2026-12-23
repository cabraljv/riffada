import { describe, expect, it } from 'vitest'
import { GATE } from '../src/audio/monitor'
import { pluckSamples } from '../src/audio/engine'

const RATE = 48_000
type GateProcessor = { process(i: Float32Array[][], o: Float32Array[][], p: Record<string, Float32Array>): boolean }
/** Runs the real processor, the same text that goes to the audio thread, in blocks of 128. */
function runThrough(input: Float32Array, leveling = 1): Float32Array {
  let ProcessorClass!: new () => GateProcessor
  new Function('registerProcessor', 'AudioWorkletProcessor', 'sampleRate', GATE)((_: string, c: typeof ProcessorClass) => (ProcessorClass = c), class { port = {} }, RATE)
  const gate = new ProcessorClass()
  const output = new Float32Array(input.length)
  for (let i = 0; i + 128 <= input.length; i += 128) gate.process([[input.subarray(i, i + 128)]], [[output.subarray(i, i + 128)]], { threshold: new Float32Array([0.004]), leveling: new Float32Array([leveling]) })
  return output
}
const peak = (x: Float32Array) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
const hiss = (n: number, level: number) => Float32Array.from({ length: n }, (_, i) => Math.sin(i * 12.9898) * level)
const noteTape = (vol: number) => pluckSamples(45, RATE, 2).map((x) => x * vol)

describe('guitar in the headphones', () => {
  it('the hiss of an idle multi-effects does not get through', () => {
    expect(peak(runThrough(hiss(RATE, 0.002)))).toBeLessThan(0.0005)
  })
  it('a stroke gets through whole, with no delay', () => {
    const tape = new Float32Array(RATE * 2.5)
    tape.set(hiss(RATE / 2, 0.001))
    tape.set(noteTape(0.3), RATE / 2)
    const s = runThrough(tape)
    const start = s.findIndex((v, i) => i >= RATE / 2 && Math.abs(v) > 0.02)
    expect((start - RATE / 2) / RATE).toBeLessThan(0.002)
    // The tail of the note is still ringing a second later.
    expect(peak(s.subarray(RATE * 1.5, RATE * 1.6))).toBeGreaterThan(0.01)
  })
  it('a quiet input and a loud one reach the amp at a similar level', () => {
    const [quiet, loud] = [0.05, 0.9].map((v) => {
      const s = runThrough(new Float32Array([...noteTape(v), ...noteTape(v), ...noteTape(v)]))
      return peak(s.subarray(RATE * 4, RATE * 5))
    })
    // Eighteen times apart at the input becomes less than twice here.
    expect(quiet / loud).toBeGreaterThan(0.5)
    expect(loud).toBeLessThanOrEqual(1)
  })
  it('a hard stroke after a dying note, or after silence, does not clip', () => {
    const silence = new Float32Array(RATE * 6).fill(0)
    for (const before of [noteTape(0.03), hiss(RATE * 2, 0.005)]) {
      const s = runThrough(new Float32Array([...before, ...silence, ...noteTape(0.9)]))
      expect(peak(s)).toBeLessThanOrEqual(0.61)
    }
  })
  it('no effect means no effect: what comes out is what went in', () => {
    const tape = new Float32Array([...hiss(RATE, 0.002), ...noteTape(0.4)])
    const s = runThrough(tape, 0)
    const whole = tape.length - (tape.length % 128)
    expect(s.subarray(0, whole)).toEqual(tape.subarray(0, whole))
  })
})
