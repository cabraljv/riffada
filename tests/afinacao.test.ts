import { describe, expect, it } from 'vitest'
import { Afinador } from '../src/audio/afinador'
import { OnsetDetector } from '../src/audio/detect'
import { pluckSamples } from '../src/audio/engine'
import { emDia, lerAfinacao, nomeAfinacao, PADRAO, semitons, sobra, VALE } from '../src/music/afinacao'
import { parseSheet } from '../src/music/cifra'
import { RATE } from './guitarrista'

const DROP_D = [38, 45, 50, 55, 59, 64]
const MEIO = PADRAO.map((m) => m - 1)

describe('afinação da cifra', () => {
  it.each([
    ['E A D G B E', PADRAO], ['D A D G B E', DROP_D], ['DADGBe', DROP_D], ['Eb Ab Db Gb Bb Eb', MEIO], ['D# G# C# F# A# D#', MEIO],
    ['Drop D', DROP_D], ['drop C#', DROP_D.map((m) => m - 1)], ['Drop C', DROP_D.map((m) => m - 2)], ['meio tom abaixo', MEIO], ['1/2 tom abaixo', MEIO],
    ['um tom abaixo', PADRAO.map((m) => m - 2)], ['1 tom e meio abaixo', PADRAO.map((m) => m - 3)], ['padrão', PADRAO], ['D A D G A D', [38, 45, 50, 55, 57, 62]],
  ])('%s', (texto, certo) => expect(lerAfinacao(texto)).toEqual(certo))
  it('o que não é afinação não vira uma', () => {
    for (const t of ['', 'E A D', 'boa sorte', 'A guitarra base e a solo', 'A B C D E F G']) expect(lerAfinacao(t), t).toBeNull()
  })
  it('sai da linha certa da cifra, e sem ela vale a padrão', () => {
    expect(parseSheet('Tom: D\nAfinação: D A D G B E\n\nD   G\noi  oi').afinacao).toEqual(DROP_D)
    expect(parseSheet('(Afinação em Eb Ab Db Gb Bb Eb)\nD   G\noi  oi').afinacao).toEqual(MEIO)
    const s = parseSheet('Afinação: a de sempre\nD   G\noi  oi')
    expect(s.afinacao).toEqual(PADRAO)
    expect(s.chords).toEqual(['D', 'G'])
  })
  it('separa o que a guitarra toda desceu do que só uma corda desceu', () => {
    expect([semitons(MEIO), sobra(MEIO)]).toEqual([-1, [0, 0, 0, 0, 0, 0]])
    expect([semitons(DROP_D), sobra(DROP_D)]).toEqual([0, [-2, 0, 0, 0, 0, 0]])
    expect([PADRAO, MEIO, DROP_D].map(nomeAfinacao)).toEqual(['Afinação padrão em Mi', 'Meio tom abaixo', 'Drop D'])
  })
})

it('a conferência vale 30 minutos, e só para a mesma afinação', () => {
  const c = { em: 1_000_000, cordas: PADRAO }
  expect(emDia(null, PADRAO)).toBe(false)
  expect(emDia(c, PADRAO, c.em + VALE - 1)).toBe(true)
  expect(emDia(c, PADRAO, c.em + VALE)).toBe(false)
  expect(emDia(c, DROP_D, c.em + 1000)).toBe(false)
})

/** Toca as cordas dadas, uma depois da outra, até o afinador ficar pronto ou acabarem. */
function toca(a: Afinador, notas: number[], dura: number) {
  const ear = new OnsetDetector()
  const passo = Math.round(dura * RATE)
  const fita = new Float32Array(8192 + notas.length * passo)
  notas.forEach((m, k) => fita.set(pluckSamples(m, RATE, dura).subarray(0, passo).map((v) => v * 0.3), 8192 + k * passo))
  for (let fim = 8192; fim <= fita.length; fim += 1024) a.ouve({ samples: fita.subarray(fim - 8192, fim), rate: RATE, onset: ear.feed(fita.subarray(fim - 1024, fim), fim / RATE), at: fim / RATE })
  return a.estado
}
describe('conferir antes da música', () => {
  it('com tudo no lugar, uma palhetada por corda basta', () => {
    for (const cordas of [PADRAO, DROP_D, MEIO]) expect(toca(new Afinador(cordas, true), cordas, 1).fase, nomeAfinacao(cordas)).toBe('pronta')
  })
  it('corda fora do lugar abre o medidor e não passa', () => {
    expect(toca(new Afinador(PADRAO, true), [39.7], 2)).toMatchObject({ fase: 'conferir', corda: 0, medidor: true })
  })
  it('guitarra na afinação padrão não passa por Drop D nem por meio tom abaixo', () => {
    for (const cordas of [DROP_D, MEIO]) expect(toca(new Afinador(cordas, true), PADRAO, 1).fase).not.toBe('pronta')
  })
})
