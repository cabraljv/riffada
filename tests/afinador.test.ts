import { describe, expect, it } from 'vitest'
import { Afinador, centsAte, ehHarmonico, oQueSoou, ouveCorda, type Leitura } from '../src/audio/afinador'
import { OnsetDetector } from '../src/audio/detect'
import { pluckSamples } from '../src/audio/engine'
import { midiToFreq, TUNING } from '../src/music/theory'
import { RATE } from './guitarrista'

/** Toca notas em sequência (altura em semitons, com fração) e passa pelo afinador como a entrada de áudio faz. */
function toca(a: Afinador, notas: number[], { vol = 0.3, dura = 2.9, chiado = 0.0004 } = {}) {
  const passo = Math.round(dura * RATE)
  const fita = new Float32Array(notas.length * passo + 8192)
  notas.forEach((m, k) => {
    const s = pluckSamples(m, RATE, 4)
    // A corda continua soando até ser vencida pela próxima, mais fraca.
    for (let i = 0; i < s.length && 8192 + k * passo + i < fita.length; i++) fita[8192 + k * passo + i] += s[i] * vol * (i < passo ? 1 : Math.exp(-(i - passo) / 4000))
  })
  let seed = 5
  for (let i = 0; i < fita.length; i++) fita[i] += (((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1) * chiado
  const ear = new OnsetDetector()
  const t0 = relogio
  const lidas: Leitura[] = []
  for (let fim = 8192; fim <= fita.length; fim += 1024) {
    const at = t0 + fim / RATE
    lidas.push(a.ouve({ samples: fita.subarray(fim - 8192, fim), rate: RATE, onset: ear.feed(fita.subarray(fim - 1024, fim), at), at }))
    relogio = at
  }
  return lidas
}
let relogio = 0

describe('altura da corda', () => {
  it('acerta as seis cordas, e desafinadas, com erro menor que 2 centésimos', () => {
    for (const midi of TUNING) for (const fora of [-0.9, -0.12, 0, 0.07, 0.6]) {
      const som = ouveCorda(pluckSamples(midi + fora, RATE, 1).slice(12000, 20192), RATE)
      expect(som, `${midi + fora}`).not.toBeNull()
      expect(Math.abs(centsAte(som!.freq, midi) - fora * 100), `${midi + fora}`).toBeLessThan(2)
    }
  })
  it('ouve guitarra baixa e com desvio de zero na placa', () => {
    const s = pluckSamples(40, RATE, 1).slice(12000, 20192).map((v) => v * 0.02 + 0.05)
    expect(Math.abs(centsAte(ouveCorda(s, RATE)!.freq, 40))).toBeLessThan(3)
  })
  it('silêncio e chiado não viram nota', () => {
    expect(ouveCorda(new Float32Array(8192), RATE)).toBeNull()
    expect(ouveCorda(Float32Array.from({ length: 8192 }, (_, i) => Math.sin(i * i * 12.9898) * 0.05), RATE)).toBeNull()
  })
  it('diz a nota e a oitava certas mesmo quando o palpite é um harmônico', () => {
    const f = { samples: pluckSamples(42, RATE, 1).slice(6000, 14192), rate: RATE }
    expect(oQueSoou(f, 61)).toEqual({ midi: 42, exata: true })
    expect(oQueSoou({ samples: new Float32Array(8192), rate: RATE }, 61)).toEqual({ midi: 61, exata: false })
  })
  it('a 5ª morrendo não vira a 1ª corda', () => {
    const t = (f: number, g: number) => Float32Array.from({ length: 8192 }, (_, i) => g * Math.sin((2 * Math.PI * f * i) / RATE))
    const la = t(330, 0.05).map((v, i) => v + 0.008 * Math.sin((2 * Math.PI * 110 * i) / RATE))
    expect(ehHarmonico(la, RATE, 330)).toBe(true)
    expect(ehHarmonico(pluckSamples(64, RATE, 1).slice(12000, 20192), RATE, midiToFreq(64))).toBe(false)
  })
  it('o harmônico da casa 12 vale como a corda solta', () => expect(centsAte(164.81, 40)).toBeCloseTo(0, 0))
})

describe('afinador guiado', () => {
  it('passa sozinho pelas seis cordas, pede para conferir e termina', () => {
    const a = new Afinador()
    TUNING.forEach((m, i) => {
      expect(a.estado).toMatchObject({ fase: 'afinar', corda: i })
      toca(a, [m])
    })
    expect(a.estado).toMatchObject({ fase: 'conferir', corda: 0, medidor: false })
    toca(a, TUNING, { dura: 0.8 })
    expect(a.estado.fase).toBe('pronta')
  })
  it('não sai da corda desafinada e diz para que lado ir', () => {
    const a = new Afinador()
    toca(a, [39.8])
    expect(a.estado).toMatchObject({ corda: 0, afinada: false })
    expect(a.estado.cents).toBeLessThan(-15)
    toca(a, [40.15])
    expect(a.estado.cents).toBeGreaterThan(10)
    expect(a.estado.corda).toBe(0)
  })
  it('segue a mão: tocar outra corda que falta leva até ela', () => {
    const a = new Afinador()
    toca(a, [50], { dura: 3.6 })
    expect(a.estado.feitas).toEqual([false, false, true, false, false, false])
  })
  it('tocar de novo a corda pronta avisa que ela já foi, sem mandar apertar a da vez', () => {
    const a = new Afinador()
    toca(a, [40])
    toca(a, [40.1], { dura: 1 })
    expect(a.estado).toMatchObject({ corda: 1, medidor: true, pronta: 0, cents: null })
    toca(a, [44.7], { dura: 1 })
    expect(a.estado).toMatchObject({ corda: 1, pronta: null })
    expect(a.estado.cents).toBeLessThan(-20)
  })
  it('não passa enquanto a nota escorrega, e mostra a corda pronta antes de ir para a próxima', () => {
    const a = new Afinador()
    // Corda real: começa acima e cai, cruzando o ponto certo sem parar nele.
    const n = Math.round(RATE * 1.4)
    const fita = new Float32Array(n + 8192)
    let fase = 0
    for (let i = 0; i < n; i++) {
      fase += (midiToFreq(40 + 0.12 - (0.3 * i) / n) * 2 * Math.PI) / RATE
      fita[8192 + i] = 0.2 * (Math.sin(fase) + 0.5 * Math.sin(2 * fase) + 0.3 * Math.sin(3 * fase))
    }
    for (let fim = 8192; fim <= fita.length; fim += 1024) a.ouve({ samples: fita.subarray(fim - 8192, fim), rate: RATE, onset: fim === 9216, at: (relogio += 1024 / RATE) })
    expect(a.estado).toMatchObject({ corda: 0, passou: false })
    const lidas = toca(a, [40], { dura: 3.4 })
    const quando = (f: (l: Leitura) => boolean) => (lidas.findIndex(f) * 1024) / RATE
    expect(quando((l) => l.passou)).toBeGreaterThan(1.2)
    expect(quando((l) => l.corda === 1) - quando((l) => l.passou)).toBeGreaterThan(1)
  })
  it('confere em qualquer ordem e aceita a corda que ainda está assentando', () => {
    const a = new Afinador()
    TUNING.forEach((m) => toca(a, [m]))
    toca(a, [50.1, 59.12, 40.1, 45.12, 64, 55.1], { dura: 0.8 })
    expect(a.estado.fase).toBe('pronta')
  })
  it('a corda que acabou de afinar, ainda soando, não aparece como a próxima desafinada', () => {
    const a = new Afinador()
    const depois = toca(a, [40], { dura: 3.4 }).filter((l) => l.corda === 1)
    expect(depois.length).toBeGreaterThan(5)
    expect(depois.every((l) => l.cents === null)).toBe(true)
  })
  it('na conferência, corda que saiu do lugar volta para o medidor e depois segue', () => {
    const a = new Afinador()
    TUNING.forEach((m) => toca(a, [m]))
    toca(a, [40, 44.8])
    expect(a.estado).toMatchObject({ fase: 'conferir', corda: 1, medidor: true })
    toca(a, [45])
    expect(a.estado).toMatchObject({ corda: 2, medidor: false })
  })
  it('escolher uma corda leva só a ela, e depois volta para as que faltam', () => {
    const a = new Afinador()
    a.ir(3)
    toca(a, [55])
    expect(a.estado).toMatchObject({ fase: 'afinar', corda: 4 })
    expect(a.estado.feitas[3]).toBe(true)
  })
  it('zumbido da tomada não é corda desafinada', () => {
    const a = new Afinador()
    const fita = Float32Array.from({ length: RATE * 2 }, (_, i) => 0.0012 * Math.sin((2 * Math.PI * 60 * i) / RATE) + 0.0005 * Math.sin((2 * Math.PI * 180 * i) / RATE))
    for (let fim = 8192; fim < fita.length; fim += 1024) a.ouve({ samples: fita.subarray(fim - 8192, fim), rate: RATE, onset: false, at: (relogio += 1024 / RATE) })
    expect(a.estado.cents).toBeNull()
    toca(a, [40])
    expect(a.estado.corda).toBe(1)
  })
  it('não ouve a nota de referência que o próprio app toca', () => {
    const a = new Afinador()
    a.ignora(relogio + 5)
    toca(a, [40])
    expect(a.estado).toMatchObject({ corda: 0, cents: null })
  })
})
