// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { LogEvent } from '../src/log/events'
import { log, screenOf } from '../src/log/log'

const chord = (ok: boolean): LogEvent => ({ type: 'chord', chord: 'F', how: 'heard', ok, ms: 1 })

describe('log database', () => {
  beforeEach(() => log.clear())

  it('writes, adds up the skills and hands them out in pages', async () => {
    for (let i = 0; i < 5; i++) log.add(chord(i > 1))
    await log.flush()
    log.add(chord(true))
    expect(await log.skills()).toMatchObject([{ k: 'chord:F', n: 6, right: 4, recent: '001111' }])
    const first = await log.nextBatch(0, 4)
    const second = await log.nextBatch(first.to, 4)
    expect([first.list.length, second.list.length]).toEqual([4, 2])
    expect(new Set([...first.list, ...second.list].map((e) => e.eid)).size).toBe(6)
    expect((await log.nextBatch(second.to, 4)).list).toEqual([])
  })
  it('coming back after half an hour opens another session, only once', async () => {
    log.add(chord(true))
    const now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now + 31 * 60_000)
    log.add(chord(true))
    log.add(chord(true))
    clock.mockRestore()
    const everything = await log.everything()
    expect(everything.map((e) => e.type)).toEqual(['chord', 'session', 'chord', 'chord'])
    expect(new Set(everything.map((e) => e.sid)).size).toBe(2)
  })
  it('the chord sheet that comes in the address does not go into the log', () => {
    expect(screenOf(['songs', 'new', 'a whole chord sheet'])).toBe('songs/new')
  })
})
