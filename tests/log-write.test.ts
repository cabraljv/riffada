// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { LogEvent } from '../src/log/events'
import { log, screenOf } from '../src/log/log'

const chord = (ok: boolean): LogEvent => ({ type: 'chord', chord: 'F', how: 'heard', ok, ms: 1 })

describe('banco do registro', () => {
  beforeEach(() => log.clear())

  it('grava, soma as habilidades e entrega em páginas', async () => {
    for (let i = 0; i < 5; i++) log.add(chord(i > 1))
    await log.flush()
    log.add(chord(true))
    expect(await log.skills()).toMatchObject([{ k: 'chord:F', n: 6, right: 4, recent: '001111' }])
    const first = await log.nextBatch(0, 4)
    const two = await log.nextBatch(first.to, 4)
    expect([first.list.length, two.list.length]).toEqual([4, 2])
    expect(new Set([...first.list, ...two.list].map((e) => e.eid)).size).toBe(6)
    expect((await log.nextBatch(two.to, 4)).list).toEqual([])
  })
  it('voltar depois de meia hora abre outra sessão, uma vez só', async () => {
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
  it('a cifra que vem no endereço não entra no registro', () => {
    expect(screenOf(['songs', 'new', 'cifra inteira'])).toBe('songs/new')
  })
})
