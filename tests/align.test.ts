import { describe, expect, it } from 'vitest'
import { fromText } from '../dev/align/sheet'
import { testCase } from '../dev/align/measure'

/** Banda sintética com introdução, solo fora da cifra, andamento que oscila e voz. O gabarito é conhecido. */
describe('alinhar áudio e cifra', { timeout: 40_000 }, () => {
  const ready = () => testCase('que-pais', 1, 'exact')
  let first: ReturnType<typeof ready> | undefined
  it('acha a sequência pronta na gravação, meio tom abaixo', () => {
    const r = (first ??= ready())
    expect(r.m.shift).toBe(-1)
    expect(r.right).toBeGreaterThan(0.95)
    expect(r.median).toBeLessThan(30)
  })
  it('acha quanto dura cada acorde da cifra importada', () => {
    const r = testCase('natasha', 2, 'approximate')
    expect(r.chord).toBeGreaterThan(0.95)
    expect(r.median).toBeLessThan(30)
  })
  it('o mesmo áudio dá sempre o mesmo mapa', () => {
    first ??= ready()
    expect(ready().m).toEqual(first.m)
  })
  it('lê seções e linhas do texto colado', () => {
    expect(fromText('[Intro]\nEm  C\n\n[Verso]\nG  D\nla la').sections.map((t) => [t.chord, t.start])).toEqual([['Em', 'section'], ['C', undefined], ['G', 'section'], ['D', undefined]])
  })
})
