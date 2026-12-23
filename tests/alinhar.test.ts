import { describe, expect, it } from 'vitest'
import { deTexto } from '../dev/alinhar/cifra'
import { caso } from '../dev/alinhar/medir'

/** Banda sintética com introdução, solo fora da cifra, andamento que oscila e voz. O gabarito é conhecido. */
describe('alinhar áudio e cifra', { timeout: 40_000 }, () => {
  const pronta = () => caso('que-pais', 1, 'exata')
  let primeira: ReturnType<typeof pronta> | undefined
  it('acha a sequência pronta na gravação, meio tom abaixo', () => {
    const r = (primeira ??= pronta())
    expect(r.m.tom).toBe(-1)
    expect(r.certo).toBeGreaterThan(0.95)
    expect(r.mediana).toBeLessThan(30)
  })
  it('acha quanto dura cada acorde da cifra importada', () => {
    const r = caso('natasha', 2, 'aproximada')
    expect(r.acorde).toBeGreaterThan(0.95)
    expect(r.mediana).toBeLessThan(30)
  })
  it('o mesmo áudio dá sempre o mesmo mapa', () => {
    primeira ??= pronta()
    expect(pronta().m).toEqual(primeira.m)
  })
  it('lê seções e linhas do texto colado', () => {
    expect(deTexto('[Intro]\nEm  C\n\n[Verso]\nG  D\nla la').trechos.map((t) => [t.acorde, t.inicio])).toEqual([['Em', 'secao'], ['C', undefined], ['G', 'secao'], ['D', undefined]])
  })
})
