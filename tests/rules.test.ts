import { describe, expect, it } from 'vitest'
import { TROPHIES } from '../src/data/rewards'
import { exercise, markKnown, lesson, song, unmarkKnown, time, theory, chordChange } from '../src/rules/earnings'
import { learnChords, rust, playedChord } from '../src/rules/memory'
import { earnedTrophies, grantAwards } from '../src/rules/awards'
import { EMPTY } from '../src/state/progress'
import type { Save } from '../src/types/save'

/** A date far from today, to break if a rule looks at the clock instead of the time it was given. */
const NOW = new Date(2031, 4, 10, 20).getTime()
const DAY = 864e5
const freeze = <T,>(x: T): T => {
  if (x && typeof x === 'object') Object.values(Object.freeze(x)).forEach(freeze)
  return x
}
/** Frozen: a rule that changes what it was given blows up here. */
const given = (p: Partial<Save>): Save => freeze(structuredClone({ ...EMPTY, ...p }))

describe('chord memory', () => {
  it('the firmer the chord, the longer it lasts without playing', () => {
    const rusty = (days: number) => [0, 1, 2, 3, 4, 5, 9].map((level) => rust({ level, last: NOW - days * DAY }, NOW) >= 1)
    expect(rusty(1)).toEqual([true, false, false, false, false, false, false])
    expect(rusty(7)).toEqual([true, true, true, true, false, false, false])
    expect(rusty(30)).toEqual([true, true, true, true, true, true, true])
  })
  it('playing clean climbs once a day, a mistake always steps down', () => {
    const yesterday = { level: 2, last: NOW - DAY }
    const leveledUp = playedChord(yesterday, true, NOW)
    expect(leveledUp).toEqual({ level: 3, last: NOW })
    expect(playedChord(leveledUp, true, NOW + 60_000)).toEqual({ level: 3, last: NOW + 60_000 })
    expect(playedChord(leveledUp, false, NOW + 60_000)).toEqual({ level: 2, last: NOW + 60_000 })
  })
  it('learning does not touch the ones already there', () => {
    const { chords } = given({ chords: { Em: { level: 4, last: 1 } } })
    expect(learnChords(chords, ['Em', 'G'], 1, NOW)).toEqual({ Em: { level: 4, last: 1 }, G: { level: 1, last: NOW } })
  })
})

describe('what it pays', () => {
  const l = { id: 'x', teaches: ['Em'] }
  it('lesson: first time, repeat and show', () => {
    const fresh = given({})
    const a = lesson(fresh, l, 1, NOW)
    expect(a).toEqual({ changes: { lessons: { x: { status: 'done', picks: 3, at: NOW } }, chords: { Em: { level: 1, last: NOW } } }, reward: { fans: 120, picks: 3, first: true } })
    const b = lesson(given(a.changes), l, 0, NOW + 1)
    expect(b.reward).toEqual({ fans: 20, picks: 1, first: false })
    expect(b.changes.lessons!.x).toEqual({ status: 'done', picks: 3, at: NOW + 1 })
    expect(lesson(fresh, { ...l, show: true }, 1, NOW).reward.fans).toBe(240)
  })
  it('song', () => expect([0, 0.6, 1].map((n) => song(n).fans)).toEqual([30, 40, 50]))
  it('theory: new lesson, repeated one and lab', () => {
    const a = theory(given({}), 'x', 1, NOW)
    expect(a).toEqual({ changes: { theory: { x: { picks: 3, at: NOW } } }, reward: { fans: 110, picks: 3, first: true } })
    expect(theory(given(a.changes), 'x', 1, NOW).reward).toEqual({ fans: 25, picks: 3, first: false })
    expect(theory(given({}), null, 1, NOW)).toEqual({ changes: {}, reward: { fans: 25, picks: 3, first: false } })
  })
  it('change: only a record changes what is saved', () => {
    const s = given({ changes: { 'A / D': 20 } })
    expect(chordChange(s, 'A / D', 20)).toEqual({ changes: {}, isRecord: false, fans: 10 })
    expect(chordChange(s, 'A / D', 21)).toEqual({ changes: { changes: { 'A / D': 21 } }, isRecord: true, fans: 21 })
  })
  it('exercise: saves the attempt and pays more for a record', () => {
    const t = { at: NOW, v: 80, judgedBy: 'mic' as const }
    const a = exercise(given({}), 'spider', t)
    expect(a).toEqual({ changes: { drills: { spider: [t] } }, feat: 'first', fans: 15 })
    expect(exercise(given(a.changes), 'spider', { ...t, v: 81 })).toMatchObject({ feat: 'record', fans: 20 })
  })
  it('time: the goal comes once a day, and the minute that makes the day count asks for a check', () => {
    const s = given({ goal: 2 })
    expect(time(s, 59, NOW)).toEqual({ changes: { days: { '2031-05-10': 59 } }, goal: false, check: false })
    expect(time(s, 60, NOW)).toMatchObject({ goal: false, check: true })
    const reached = time(s, 120, NOW)
    expect(reached).toEqual({ changes: { days: { '2031-05-10': 120 }, goalsMet: { '2031-05-10': true } }, goal: true, check: true })
    expect(time(given({ goal: 2, ...reached.changes }), 60, NOW)).toMatchObject({ goal: false, check: false })
    expect(time(given({ goal: 2, ...reached.changes }), 120, NOW + DAY).goal).toBe(true)
  })
  it('saying you do not know it undoes what saying you know it did', () => {
    const s = given({})
    const known = markKnown(s, ['meet-guitar', 'tune'], NOW)
    expect(Object.keys(known.lessons)).toEqual(['meet-guitar', 'tune'])
    expect(unmarkKnown(freeze(unmarkKnown(freeze(known), 'tune')), 'meet-guitar')).toEqual({ lessons: {}, chords: {} })
  })
})

describe('awards', () => {
  it('every trophy has its condition, and nothing else does', () => expect(Object.keys(earnedTrophies(EMPTY, NOW)).sort()).toEqual(TROPHIES.map((t) => t.id).sort()))
  it('the streak counts from the time it was given', () => {
    const s = given({ days: { '2031-05-08': 60, '2031-05-09': 60, '2031-05-10': 60 } })
    expect(earnedTrophies(s, NOW).streak3).toBe(true)
    expect(earnedTrophies(s, NOW + 2 * DAY).streak3).toBe(false)
  })
  it('adds the fans and returns only what is new, in the order the screen shows it', () => {
    const s = given({ fans: 390, trophies: { five: 1 }, chords: Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((c) => [c, { level: 1, last: 1 }])), changes: { x: 30 } })
    const { changes, awards } = grantAwards(s, 110, NOW)
    expect(changes).toEqual({ fans: 500, trophies: { five: 1, change30: NOW } })
    expect(awards.map((p) => p.type)).toEqual(['level', 'guitar', 'trophy'])
    expect(grantAwards(given({ ...s, ...changes }), 0, NOW + 1)).toEqual({ changes, awards: [] })
  })
})
