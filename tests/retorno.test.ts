import { describe, expect, it } from 'vitest'
import { PORTA } from '../src/audio/retorno'
import { pluckSamples } from '../src/audio/engine'

const RATE = 48_000
type Porta = { process(i: Float32Array[][], o: Float32Array[][], p: Record<string, Float32Array>): boolean }
/** Roda o processador de verdade, o mesmo texto que vai para a thread de áudio, em blocos de 128. */
function passa(entrada: Float32Array, nivela = 1): Float32Array {
  let Classe!: new () => Porta
  new Function('registerProcessor', 'AudioWorkletProcessor', 'sampleRate', PORTA)((_: string, c: typeof Classe) => (Classe = c), class { port = {} }, RATE)
  const porta = new Classe()
  const saida = new Float32Array(entrada.length)
  for (let i = 0; i + 128 <= entrada.length; i += 128) porta.process([[entrada.subarray(i, i + 128)]], [[saida.subarray(i, i + 128)]], { limiar: new Float32Array([0.004]), nivela: new Float32Array([nivela]) })
  return saida
}
const pico = (x: Float32Array) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
const chiado = (n: number, nivel: number) => Float32Array.from({ length: n }, (_, i) => Math.sin(i * 12.9898) * nivel)
const nota = (vol: number) => pluckSamples(45, RATE, 2).map((x) => x * vol)

describe('guitarra no fone', () => {
  it('chiado da pedaleira parada não passa', () => {
    expect(pico(passa(chiado(RATE, 0.002)))).toBeLessThan(0.0005)
  })
  it('a palhetada passa inteira, sem atraso', () => {
    const fita = new Float32Array(RATE * 2.5)
    fita.set(chiado(RATE / 2, 0.001))
    fita.set(nota(0.3), RATE / 2)
    const s = passa(fita)
    const comeca = s.findIndex((v, i) => i >= RATE / 2 && Math.abs(v) > 0.02)
    expect((comeca - RATE / 2) / RATE).toBeLessThan(0.002)
    // O fim da nota ainda está soando um segundo depois.
    expect(pico(s.subarray(RATE * 1.5, RATE * 1.6))).toBeGreaterThan(0.01)
  })
  it('entrada baixa e entrada alta chegam parecidas no amplificador', () => {
    const [baixa, alta] = [0.05, 0.9].map((v) => {
      const s = passa(new Float32Array([...nota(v), ...nota(v), ...nota(v)]))
      return pico(s.subarray(RATE * 4, RATE * 5))
    })
    // Dezoito vezes de diferença na entrada viram menos de duas aqui.
    expect(baixa / alta).toBeGreaterThan(0.5)
    expect(alta).toBeLessThanOrEqual(1)
  })
  it('palhetada forte depois de nota morrendo, ou de silêncio, não estoura', () => {
    const espera = new Float32Array(RATE * 6).fill(0)
    for (const antes of [nota(0.03), chiado(RATE * 2, 0.005)]) {
      const s = passa(new Float32Array([...antes, ...espera, ...nota(0.9)]))
      expect(pico(s)).toBeLessThanOrEqual(0.61)
    }
  })
  it('sem efeito é sem efeito: sai igual ao que entrou', () => {
    const fita = new Float32Array([...chiado(RATE, 0.002), ...nota(0.4)])
    const s = passa(fita, 0)
    const inteiro = fita.length - (fita.length % 128)
    expect(s.subarray(0, inteiro)).toEqual(fita.subarray(0, inteiro))
  })
})
