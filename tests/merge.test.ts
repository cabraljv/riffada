import { describe, expect, it } from 'vitest'
import { mergeSaves } from '../src/account/merge'
import { EMPTY } from '../src/state/progress'
import type { ImportedSong, Save } from '../src/types/save'

const s = (p: Partial<Save>): Save => ({ ...EMPTY, ...p })
const lesson = (picks: number, at: number, status: 'done' | 'known' = 'done') => ({ status, picks, at })
const song = (id: string, at: number, title = id): ImportedSong => ({ id, title, artist: '', text: '', bpm: 90, strum: 'down4', beats: 4, at })

describe('merging two devices', () => {
  it('first time: joins them without counting twice', () => {
    const r = mergeSaves(null, s({ fans: 100, days: { a: 60 }, lessons: { x: lesson(1, 5) } }), s({ fans: 300, days: { a: 90, b: 30 }, lessons: { x: lesson(3, 2), y: lesson(2, 1) } }))
    expect(r).toMatchObject({ fans: 300, days: { a: 90, b: 30 }, lessons: { x: { picks: 3, at: 5 }, y: { picks: 2 } } })
  })
  it('both practiced: adds what each one earned', () => {
    const base = s({ fans: 100, days: { a: 60 } })
    expect(mergeSaves(base, s({ fans: 150, days: { a: 120 } }), s({ fans: 130, days: { a: 90, b: 40 } }))).toMatchObject({ fans: 180, days: { a: 150, b: 40 } })
  })
  it('deleting on one device holds, and does not come back', () => {
    const base = s({ songs: [song('m1', 1), song('m2', 2)], lessons: { x: lesson(0, 1, 'known') } })
    const r = mergeSaves(base, s({ songs: [song('m2', 2)], lessons: {} }), s({ ...base, songs: [song('m1', 1), song('m2', 2), song('m3', 3)] }))
    expect(r.songs.map((m) => m.id)).toEqual(['m3', 'm2'])
    expect(r.lessons).toEqual({})
  })
  it('deleted on one side and edited on the other: the edit wins', () => {
    const base = s({ songs: [song('m1', 1)] })
    expect(mergeSaves(base, s({}), s({ songs: [song('m1', 9, 'new')] })).songs[0].title).toBe('new')
  })
  it('the highest record wins, and the oldest trophy', () => {
    const base = s({ changes: { k: 10 } })
    expect(mergeSaves(base, s({ changes: { k: 20 }, trophies: { t: 9 } }), s({ changes: { k: 15 }, trophies: { t: 4 } }))).toMatchObject({ changes: { k: 20 }, trophies: { t: 4 } })
  })
  it('settings follow whoever changed them, but the audio input belongs to each device', () => {
    const cube = { id: 'c', name: 'Cube Baby' }
    expect(mergeSaves(s({}), s({ input: cube, cable: true }), s({ leftHanded: true, goal: 30, input: { id: 'z', name: 'other' } }))).toMatchObject({ leftHanded: true, goal: 30, input: cube, cable: true })
    expect(mergeSaves(s({ goal: 30 }), s({ goal: 45 }), s({ goal: 30 })).goal).toBe(45)
  })
  it('practice history: joins the attempts of both, without repeats', () => {
    const t = (at: number, v: number) => ({ at, v, judgedBy: 'mic' as const })
    const base = s({ drills: { spider: [t(1, 60)] } })
    const r = mergeSaves(base, s({ drills: { spider: [t(1, 60), t(5, 70)] } }), s({ drills: { spider: [t(1, 60), t(3, 65)], gallop: [t(2, 80)] } }))
    expect(r.drills.spider.map((x) => x.v)).toEqual([60, 65, 70])
    expect(r.drills.gallop).toHaveLength(1)
  })
  it('plan of the day: joins what is done and does not lose the plan', () => {
    const plan = [{ id: 'tune', minutes: 1, route: ['practice', 'tuner'], icon: 'tuner' as const, why: { t: 'tune' as const } }]
    expect(mergeSaves(null, s({ setlist: { day: 'd', done: ['a'], plan } }), s({ setlist: { day: 'd', done: ['b'] } })).setlist).toEqual({ day: 'd', done: ['a', 'b'], plan })
  })
  it('merged with itself, nothing changes', () => {
    const x = s({ fans: 50, days: { a: 10 }, songs: [song('m', 1)], lessons: { l: lesson(2, 3) }, setlist: { day: 'd', done: ['a'] } })
    expect(mergeSaves(x, x, x)).toEqual(x)
    expect(mergeSaves(null, x, x)).toEqual(x)
  })
})
