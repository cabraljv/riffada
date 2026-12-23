import { describe, expect, it } from 'vitest'
import { fromText } from '../dev/align/sheet'
import { testCase } from '../dev/align/measure'

/** A synthetic band with an intro, a solo outside the sheet, a drifting tempo and a voice. The answer key is known. */
describe('aligning audio and sheet', { timeout: 40_000 }, () => {
  const ready = () => testCase('que-pais', 1, 'exact')
  let first: ReturnType<typeof ready> | undefined
  it('finds the built-in progression in the recording, half a step down', () => {
    const r = (first ??= ready())
    expect(r.m.shift).toBe(-1)
    expect(r.right).toBeGreaterThan(0.95)
    expect(r.median).toBeLessThan(30)
  })
  it('finds how long each chord of the imported sheet lasts', () => {
    const r = testCase('natasha', 2, 'approximate')
    expect(r.chord).toBeGreaterThan(0.95)
    expect(r.median).toBeLessThan(30)
  })
  it('the same audio always gives the same map', () => {
    first ??= ready()
    expect(ready().m).toEqual(first.m)
  })
  it('reads sections and lines from the pasted text', () => {
    expect(fromText('[Intro]\nEm  C\n\n[Verse]\nG  D\nla la').sections.map((t) => [t.chord, t.start])).toEqual([['Em', 'section'], ['C', undefined], ['G', 'section'], ['D', undefined]])
  })
})
