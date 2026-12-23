import { describe, expect, it } from 'vitest'
import { pluckSamples } from '../src/audio/engine'
import { BEFORE_AMP, AFTER_AMP, PEDALS as TEXT_FONT } from '../src/audio/pedals'
import { PEDALS, pedalboardOf, PEDALBOARDS } from '../src/data/pedalboards'
import { midiToFreq } from '../src/music/theory'

const RATE = 48_000
type No = { process(i: Float32Array[][], o: Float32Array[][], p: Record<string, Float32Array>): boolean }
const classes: Record<string, new () => No> = {}
// O mesmo texto que vai para a thread de áudio.
new Function('registerProcessor', 'AudioWorkletProcessor', 'sampleRate', TEXT_FONT)((n: string, c: new () => No) => (classes[n] = c), class { port = {} }, RATE)

function runThrough(name: string, input: Float32Array, amount: number): Float32Array {
  const node = new classes[name]()
  const output = new Float32Array(input.length - (input.length % 128))
  for (let i = 0; i < output.length; i += 128) node.process([[input.subarray(i, i + 128)]], [[output.subarray(i, i + 128)]], { amount: new Float32Array([amount]) })
  return output
}
const peak = (x: Float32Array) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
const noteTape = (midi: number, vol = 0.6) => pluckSamples(midi, RATE, 2).map((x) => x * vol)

describe('pedals', () => {
  it.each(['compressor', 'wah', 'octave'])('%s não estoura, não atrasa e cala no silêncio', (name) => {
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
  it('compressor aproxima o começo do fim da nota', () => {
    const strength = (x: Float32Array, s: number) => Math.sqrt(x.subarray(s * RATE, (s + 0.1) * RATE).reduce((a, v) => a + v * v, 0))
    const drop = (x: Float32Array) => strength(x, 0.1) / strength(x, 1)
    expect(drop(runThrough('compressor', noteTape(45), 0.8))).toBeLessThan(drop(noteTape(45)) * 0.8)
  })
  // Do Mi grave ao Sol da 1ª corda. O segundo harmônico da corda grave é mais forte que a nota, e o pedal não pode seguir ele.
  it.each([40, 45, 52, 57, 64, 67])('oitavador soma uma oitava abaixo da nota %i', (midi) => {
    const tape = noteTape(midi)
    const s = runThrough('octave', tape, 1)
    const sum = s.map((v, i) => v - tape[i] * 0.8)
    const hz = midiToFreq(midi)
    const strength = (f: number) => {
      const [a, b] = [Math.cos, Math.sin].map((waveOf) => sum.subarray(9600, 9600 + RATE / 2).reduce((t, v, i) => t + v * waveOf((2 * Math.PI * f * i) / RATE), 0))
      return Math.hypot(a, b)
    }
    expect(strength(hz / 2)).toBeGreaterThan(strength(hz) * 4)
  })
  it('um processador desligado morre', () => {
    const node = new classes.wah() as No & { port: { onmessage: () => void } }
    node.port.onmessage()
    expect(node.process([[new Float32Array(128)]], [[new Float32Array(128)]], { amount: new Float32Array([1]) })).toBe(false)
  })
})

describe('pedaleiras prontas', () => {
  it('todo pedal do som está na tela, na ordem em que o som passa', () => {
    expect(PEDALS.map((p) => p.id)).toEqual([...BEFORE_AMP, ...AFTER_AMP])
  })
  it('cada uma é um som diferente e se reconhece pelo que está ligado', () => {
    for (const p of PEDALBOARDS) expect(pedalboardOf(p.tone, { ...p.pedals })).toBe(p)
    expect(new Set(PEDALBOARDS.map((p) => p.name)).size).toBe(PEDALBOARDS.length)
  })
  it('girou um botão ou tirou um pedal, já não é mais a pronta', () => {
    const [p] = PEDALBOARDS
    expect(pedalboardOf(p.tone, { ...p.pedals, reverb: 0.9 })).toBeUndefined()
    expect(pedalboardOf(p.tone, {})).toBeUndefined()
  })
  it('quem guardou o ajuste antes dos pedais continua com o som de antes', () => {
    expect(pedalboardOf('crunch', undefined)).toBeUndefined()
  })
})
