import { beforeEach, describe, expect, it } from 'vitest'
import { LIBRARY } from '../src/music/chords'
import { dayKey } from '../src/rules/days'
import { setlist, songForToday } from '../src/rules/setlist'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'

const s = () => useStore.getState()
const now = { level: 2, last: Date.now() }

describe('treino no store', () => {
  beforeEach(() => s().restore({ ...EMPTY, started: true, chords: { Em: now, E: now, Am: now, G: now } }))

  it('o plano do dia não muda quando um item é concluído', () => {
    s().planSetlist()
    const plan = s().setlist.plan!
    s().recordChange('Em / G', 80)
    s().logAttempt('spider', { v: 90, judgedBy: 'mic' })
    s().checkSetlist('change')
    s().planSetlist()
    expect(s().setlist.plan).toEqual(plan)
    expect(s().setlist.done).toEqual(['change'])
  })
  it('num dia novo o plano é refeito e os feitos zeram', () => {
    useStore.setState({ setlist: { day: '2020-01-01', done: ['tune'], plan: [] } })
    s().planSetlist()
    expect(s().setlist.day).toBe(dayKey(Date.now()))
    expect(s().setlist.done).toEqual([])
    expect(s().setlist.plan!.length).toBeGreaterThan(3)
  })
  it('o que foi feito antes de abrir o Treino continua feito', () => {
    s().checkSetlist('song')
    s().planSetlist()
    expect(s().setlist.done).toEqual(['song'])
  })
  it('guarda a tentativa, reconhece recorde e paga mais por ele', () => {
    const a = s().logAttempt('spider', { v: 70, judgedBy: 'mic' })
    const b = s().logAttempt('spider', { v: 65, judgedBy: 'mic' })
    const c = s().logAttempt('spider', { v: 75, judgedBy: 'mic' })
    expect([a.feat, b.feat, c.feat]).toEqual(['first', null, 'record'])
    expect(c.fans).toBeGreaterThan(b.fans)
    expect(s().drills.spider.map((t) => t.v)).toEqual([70, 65, 75])
  })
  it('a música do dia é a mesma de manhã e à noite', () => {
    const song = (h: number) => setlist({ ...EMPTY }, undefined, new Date(2026, 11, 23, h).getTime()).at(-1)!.route
    expect(song(23)).toEqual(song(8))
  })
})

it('a música do dia roda por tudo que já dá para tocar', () => {
  const year = (known: string[]) => new Set(Array.from({ length: 365 }, (_, d) => songForToday(known, d).id)).size
  expect(year([])).toBeGreaterThanOrEqual(3)
  expect(year(LIBRARY.flatMap((g) => g.chords))).toBeGreaterThan(6)
})
