import { describe, expect, it } from 'vitest'
import { nextLesson } from '../src/data/curriculum'
import { dayKey, shiftDay, streak } from '../src/rules/days'
import { picksFor } from '../src/rules/earnings'
import { rustyChords } from '../src/rules/memory'
import { EMPTY, readBackup } from '../src/state/progress'

const now = new Date(2026, 11, 23, 20).getTime()
const day = (n: number) => dayKey(shiftDay(now, n))

describe('progress', () => {
  it('counts days in a row and does not punish the day that is not over yet', () => {
    expect(streak({}, now)).toBe(0)
    expect(streak({ [day(0)]: 90, [day(-1)]: 90 }, now)).toBe(2)
    expect(streak({ [day(-1)]: 90, [day(-2)]: 90 }, now)).toBe(2)
    expect(streak({ [day(-2)]: 90 }, now)).toBe(0)
    expect(streak({ [day(0)]: 20, [day(-1)]: 90 }, now)).toBe(1)
  })
  it('an idle chord gets rusty, the most overdue first', () => {
    const chords = { Em: { level: 1, last: now - 3 * 864e5 }, C: { level: 0, last: now - 3 * 864e5 }, G: { level: 5, last: now - 3 * 864e5 } }
    expect(rustyChords(chords, now)).toEqual(['C', 'Em'])
  })
  it('the next lesson skips the ones already known', () => {
    expect(nextLesson({})?.id).toBe('meet-guitar')
    expect(nextLesson({ 'meet-guitar': { status: 'known', picks: 0, at: 0 } })?.id).toBe('tune')
  })
  it('picks', () => expect([0, 0.6, 0.9].map(picksFor)).toEqual([1, 2, 3]))
  it('a backup goes out and back in, and garbage is refused', () => {
    expect(readBackup(JSON.stringify({ ...EMPTY, fans: 10 })).fans).toBe(10)
    expect(() => readBackup('{"v":1,"lessons":[]}')).toThrow()
    expect(() => readBackup('{"a":1}')).toThrow()
    expect(() => readBackup('hello')).toThrow()
  })
})
