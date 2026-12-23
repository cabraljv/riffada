import { describe, expect, it } from 'vitest'
import { nextLesson } from '../src/data/curriculum'
import { dayKey, shiftDay, streak } from '../src/regras/dias'
import { picksFor } from '../src/regras/ganhos'
import { rustyChords } from '../src/regras/memoria'
import { EMPTY, readBackup } from '../src/state/progress'

const now = new Date(2026, 11, 23, 20).getTime()
const day = (n: number) => dayKey(shiftDay(now, n))

describe('progresso', () => {
  it('conta dias seguidos e não pune o dia que ainda não acabou', () => {
    expect(streak({}, now)).toBe(0)
    expect(streak({ [day(0)]: 90, [day(-1)]: 90 }, now)).toBe(2)
    expect(streak({ [day(-1)]: 90, [day(-2)]: 90 }, now)).toBe(2)
    expect(streak({ [day(-2)]: 90 }, now)).toBe(0)
    expect(streak({ [day(0)]: 20, [day(-1)]: 90 }, now)).toBe(1)
  })
  it('acorde parado enferruja, o mais atrasado primeiro', () => {
    const chords = { Em: { nivel: 1, ultimo: now - 3 * 864e5 }, C: { nivel: 0, ultimo: now - 3 * 864e5 }, G: { nivel: 5, ultimo: now - 3 * 864e5 } }
    expect(rustyChords(chords, now)).toEqual(['C', 'Em'])
  })
  it('próxima lição pula as que já sabe', () => {
    expect(nextLesson({})?.id).toBe('conheca')
    expect(nextLesson({ conheca: { status: 'sabia', palhetas: 0, em: 0 } })?.id).toBe('afinar')
  })
  it('palhetas', () => expect([0, 0.6, 0.9].map(picksFor)).toEqual([1, 2, 3]))
  it('backup vai e volta, e lixo é recusado', () => {
    expect(readBackup(JSON.stringify({ ...EMPTY, fas: 10 })).fas).toBe(10)
    expect(() => readBackup('{"v":1,"lessons":[]}')).toThrow()
    expect(() => readBackup('{"a":1}')).toThrow()
    expect(() => readBackup('oi')).toThrow()
  })
})
