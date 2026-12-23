import { beforeEach, describe, expect, it } from 'vitest'
import { LIBRARY } from '../src/music/chords'
import { dayKey } from '../src/rules/days'
import { setlist, songForToday } from '../src/rules/setlist'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'

const s = () => useStore.getState()
const now = { level: 2, last: Date.now() }

describe('practice in the store', () => {
  beforeEach(() => s().restore({ ...EMPTY, started: true, chords: { Em: now, E: now, Am: now, G: now } }))

  it('the plan of the day does not change when an item is done', () => {
    s().planSetlist()
    const plan = s().setlist.plan!
    s().recordChange('Em / G', 80)
    s().logAttempt('spider', { v: 90, judgedBy: 'mic' })
    s().checkSetlist('change')
    s().planSetlist()
    expect(s().setlist.plan).toEqual(plan)
    expect(s().setlist.done).toEqual(['change'])
  })
  it('on a new day the plan is made again and the done items reset', () => {
    useStore.setState({ setlist: { day: '2020-01-01', done: ['tune'], plan: [] } })
    s().planSetlist()
    expect(s().setlist.day).toBe(dayKey(Date.now()))
    expect(s().setlist.done).toEqual([])
    expect(s().setlist.plan!.length).toBeGreaterThan(3)
  })
  it('what was done before opening Practice stays done', () => {
    s().checkSetlist('song')
    s().planSetlist()
    expect(s().setlist.done).toEqual(['song'])
  })
  it('saves the attempt, recognizes a record and pays more for it', () => {
    const a = s().logAttempt('spider', { v: 70, judgedBy: 'mic' })
    const b = s().logAttempt('spider', { v: 65, judgedBy: 'mic' })
    const c = s().logAttempt('spider', { v: 75, judgedBy: 'mic' })
    expect([a.feat, b.feat, c.feat]).toEqual(['first', null, 'record'])
    expect(c.fans).toBeGreaterThan(b.fans)
    expect(s().drills.spider.map((t) => t.v)).toEqual([70, 65, 75])
  })
  it('the song of the day is the same in the morning and at night', () => {
    const song = (h: number) => setlist({ ...EMPTY }, undefined, new Date(2026, 11, 23, h).getTime()).at(-1)!.route
    expect(song(23)).toEqual(song(8))
  })
})

it('the song of the day goes around everything the person can already play', () => {
  const year = (known: string[]) => new Set(Array.from({ length: 365 }, (_, d) => songForToday(known, d).id)).size
  expect(year([])).toBeGreaterThanOrEqual(3)
  expect(year(LIBRARY.flatMap((g) => g.chords))).toBeGreaterThan(6)
})
