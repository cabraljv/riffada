import { describe, expect, it } from 'vitest'
import { pluckSamples } from '../src/audio/engine'
import { ANTES, DEPOIS, PEDAIS as TEXTO } from '../src/audio/pedais'
import { PEDAIS, pedaleiraDe, PEDALEIRAS } from '../src/data/pedaleiras'
import { midiToFreq } from '../src/music/theory'

const RATE = 48_000
type No = { process(i: Float32Array[][], o: Float32Array[][], p: Record<string, Float32Array>): boolean }
const classes: Record<string, new () => No> = {}
// O mesmo texto que vai para a thread de áudio.
new Function('registerProcessor', 'AudioWorkletProcessor', 'sampleRate', TEXTO)((n: string, c: new () => No) => (classes[n] = c), class { port = {} }, RATE)

function passa(nome: string, entrada: Float32Array, quanto: number): Float32Array {
  const no = new classes[nome]()
  const saida = new Float32Array(entrada.length - (entrada.length % 128))
  for (let i = 0; i < saida.length; i += 128) no.process([[entrada.subarray(i, i + 128)]], [[saida.subarray(i, i + 128)]], { quanto: new Float32Array([quanto]) })
  return saida
}
const pico = (x: Float32Array) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
const nota = (midi: number, vol = 0.6) => pluckSamples(midi, RATE, 2).map((x) => x * vol)

describe('pedais', () => {
  it.each(['compressor', 'wah', 'oitava'])('%s não estoura, não atrasa e cala no silêncio', (nome) => {
    for (const q of [0, 0.5, 1]) {
      const fita = new Float32Array(RATE * 3)
      fita.set(nota(45), RATE * 0.5)
      const s = passa(nome, fita, q)
      expect(s.every(Number.isFinite)).toBe(true)
      expect(pico(s)).toBeLessThan(1.5)
      expect(pico(s.subarray(0, RATE * 0.5))).toBe(0)
      expect((s.findIndex((v) => Math.abs(v) > 0.01) - RATE * 0.5) / RATE).toBeLessThan(0.002)
      expect(pico(s.subarray(RATE * 2.8))).toBeLessThan(0.001)
    }
  })
  it('compressor aproxima o começo do fim da nota', () => {
    const forca = (x: Float32Array, s: number) => Math.sqrt(x.subarray(s * RATE, (s + 0.1) * RATE).reduce((a, v) => a + v * v, 0))
    const queda = (x: Float32Array) => forca(x, 0.1) / forca(x, 1)
    expect(queda(passa('compressor', nota(45), 0.8))).toBeLessThan(queda(nota(45)) * 0.8)
  })
  // Do Mi grave ao Sol da 1ª corda. O segundo harmônico da corda grave é mais forte que a nota, e o pedal não pode seguir ele.
  it.each([40, 45, 52, 57, 64, 67])('oitavador soma uma oitava abaixo da nota %i', (midi) => {
    const fita = nota(midi)
    const s = passa('oitava', fita, 1)
    const soma = s.map((v, i) => v - fita[i] * 0.8)
    const hz = midiToFreq(midi)
    const forca = (f: number) => {
      const [a, b] = [Math.cos, Math.sin].map((onda) => soma.subarray(9600, 9600 + RATE / 2).reduce((t, v, i) => t + v * onda((2 * Math.PI * f * i) / RATE), 0))
      return Math.hypot(a, b)
    }
    expect(forca(hz / 2)).toBeGreaterThan(forca(hz) * 4)
  })
  it('um processador desligado morre', () => {
    const no = new classes.wah() as No & { port: { onmessage: () => void } }
    no.port.onmessage()
    expect(no.process([[new Float32Array(128)]], [[new Float32Array(128)]], { quanto: new Float32Array([1]) })).toBe(false)
  })
})

describe('pedaleiras prontas', () => {
  it('todo pedal do som está na tela, na ordem em que o som passa', () => {
    expect(PEDAIS.map((p) => p.id)).toEqual([...ANTES, ...DEPOIS])
  })
  it('cada uma é um som diferente e se reconhece pelo que está ligado', () => {
    for (const p of PEDALEIRAS) expect(pedaleiraDe(p.timbre, { ...p.pedais })).toBe(p)
    expect(new Set(PEDALEIRAS.map((p) => p.nome)).size).toBe(PEDALEIRAS.length)
  })
  it('girou um botão ou tirou um pedal, já não é mais a pronta', () => {
    const [p] = PEDALEIRAS
    expect(pedaleiraDe(p.timbre, { ...p.pedais, reverb: 0.9 })).toBeUndefined()
    expect(pedaleiraDe(p.timbre, {})).toBeUndefined()
  })
  it('quem guardou o ajuste antes dos pedais continua com o som de antes', () => {
    expect(pedaleiraDe('crunch', undefined)).toBeUndefined()
  })
})
