import { describe, expect, it } from 'vitest'
import { chartOf, drillKey, EXERCISES } from '../src/data/exercises'
import { lessonById } from '../src/data/curriculum'
import * as say from '../src/i18n/say'
import { recordPace, slowest, weights, draw } from '../src/music/cards'
import { noteMidi } from '../src/music/chart'
import { MAX_MISSES, wasClean, judgeOf, bestLap, newLadder, climb, type Ladder } from '../src/music/ladder'
import { nextGoal, feat, keepAttempt, startingBpm, LIMIT, cleanDrills, summary, urgency, type Measure } from '../src/music/history'
import { setlist } from '../src/rules/setlist'
import { EMPTY, readBackup } from '../src/state/progress'
import type { Paces, Save, Attempt } from '../src/types/save'

const bpm: Measure = { unit: 'bpm', start: 60, goal: 120 }
const min: Measure = { unit: 'min', start: 10, goal: 30 }
const T = (v: number, x: Partial<Attempt> = {}): Attempt => ({ at: 0, v, judgedBy: 'mic', ...x })
const now = new Date(2026, 11, 23, 20).getTime()

describe('history', () => {
  it('respects the limit, but never throws a record away', () => {
    let l: Attempt[] = []
    for (let i = 0; i < LIMIT * 3; i++) l = keepAttempt(l, T(i === 2 ? 150 : 60 + (i % 5), { at: i, judgedBy: i === 3 ? 'free' : 'mic' }))
    expect(l).toHaveLength(LIMIT)
    expect(summary(l, 'mic').best?.v).toBe(150)
    expect(summary(l, 'free').total).toBe(1)
    expect(l[l.length - 1].at).toBe(LIMIT * 3 - 1)
  })
  it('a record only counts against the same way of judging', () => {
    const l = [T(80), T(140, { judgedBy: 'free' })]
    expect(feat(l, T(85))).toBe('record')
    expect(feat(l, T(80))).toBeNull()
    expect(feat(l, T(60, { judgedBy: 'tap' }))).toBe('first')
    expect(feat(l, T(0))).toBeNull()
    expect(summary(l).best?.v).toBe(140)
    expect(summary(l, 'mic').best?.v).toBe(80)
  })
  it('says what to go after next', () => {
    const next = (m: Measure, list: Attempt[]) => {
      const g = nextGoal(m, list)
      return { t: g.t, v: g.v, text: say.goal(g) }
    }
    expect(next(bpm, [])).toEqual({ t: 'first', v: 60, text: 'First time: start at 60 bpm.' })
    expect(next(bpm, [T(85)])).toEqual({ t: 'next', v: 90, text: 'Clean at 85 bpm. Try 90.' })
    expect(next(bpm, [T(120)]).text).toBe('Clean at 120 bpm, goal reached. Try 125.')
    expect(next(bpm, [T(90), T(60)])).toEqual({ t: 'recover', v: 90, text: 'Clean at 90 bpm, and the last one was 60. Get back to 90.' })
    expect(nextGoal(bpm, [T(0)]).v).toBe(50)
    expect(next(min, [T(18)])).toEqual({ t: 'next', v: 20, text: 'Your best is 18 per minute. Try 20.' })
    expect(nextGoal({ unit: 'pct', start: 60, goal: 95 }, [T(98)]).v).toBe(100)
  })
  it('the ladder starts a little below what already comes out clean', () => {
    expect(startingBpm(bpm, [])).toBe(60)
    expect(startingBpm(bpm, [T(95)])).toBe(85)
    expect(startingBpm(bpm, [T(40)])).toBe(40)
    expect(startingBpm(bpm, [T(0)])).toBe(50)
  })
  it('urgency: idle and weak come before recent and strong', () => {
    const strong = urgency(bpm, [T(118, { at: now })], now)
    const weak = urgency(bpm, [T(60, { at: now })], now)
    const idle = urgency(bpm, [T(118, { at: now - 12 * 864e5 })], now)
    expect(weak).toBeGreaterThan(strong)
    expect(idle).toBeGreaterThan(weak)
    expect(urgency(bpm, [], now)).toBeGreaterThan(weak)
  })
})

describe('ladder', () => {
  const run = (from: number, cleanLaps: boolean[], ceiling?: number) => cleanLaps.reduce<Ladder>((e, clear) => climb(e, { clear, judgedBy: 'mic' }, ceiling), newLadder(from))
  it('a clean lap climbs 5, a mistake steps down 5, and the result is the fastest clean lap', () => {
    const e = run(70, [true, true, false, true])
    expect(e.laps.map((v) => v.bpm)).toEqual([70, 75, 80, 75])
    expect(e.bpm).toBe(80)
    expect(e.over).toBe(false)
    expect(bestLap(e.laps)?.bpm).toBe(75)
  })
  it(`stops at lap ${MAX_MISSES} with mistakes and goes no further`, () => {
    const e = run(70, [true, false, true, false, false, true, true])
    expect(e.over).toBe(true)
    expect(e.laps).toHaveLength(5)
  })
  it('does not go below the minimum or above the ceiling', () => {
    expect(run(40, [false]).bpm).toBe(40)
    const e = run(110, [true, true, true], 120)
    expect(e).toMatchObject({ over: true, bpm: 120 })
    expect(bestLap(e.laps)?.bpm).toBe(120)
  })
  it('nothing clean gives no result', () => expect(bestLap(run(60, [false, false, false]).laps)).toBeNull())
  it('a clean lap allows a few mistakes, not a pile of them', () => {
    expect(wasClean(28, 32)).toBe(true)
    expect(wasClean(26, 32)).toBe(false)
    expect(wasClean(0, 0)).toBe(false)
  })
  it('if the mode changes halfway, the least strict one counts', () => {
    expect(judgeOf([{ bpm: 60, clear: true, judgedBy: 'mic' }, { bpm: 65, clear: true, judgedBy: 'free' }])).toBe('free')
    expect(judgeOf([{ bpm: 60, clear: true, judgedBy: 'mic' }])).toBe('mic')
  })
})

describe('cards', () => {
  const deck = ['Em', 'G', 'D', 'C']
  const r: Paces = { Em: { s: 1, n: 9 }, G: { s: 1.2, n: 9 }, D: { s: 1.1, n: 9 }, C: { s: 4, n: 9 } }
  it('a slow chord shows up more and never twice in a row', () => {
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const seen: string[] = []
    for (let i = 0; i < 600; i++) seen.push(draw(deck, r, seen, rnd))
    const n = (c: string) => seen.filter((x) => x === c).length
    expect(n('C')).toBeGreaterThan(n('Em') * 1.3)
    expect(Math.min(...deck.map(n))).toBeGreaterThan(60)
    expect(seen.some((c, i) => c === seen[i - 1])).toBe(false)
  })
  it('works with two cards and with one', () => {
    expect(draw(['A', 'D'], {}, ['A'])).toBe('D')
    expect(draw(['A'], {}, ['A'])).toBe('A')
  })
  it('a new card counts as slow', () => expect(weights(['Em', 'F'], r)[1]).toBeGreaterThan(weights(['Em', 'F'], r)[0]))
  it('the average follows what is recent and ignores a long pause', () => {
    expect(recordPace({}, 'G', 300).G.s).toBe(12)
    const a = recordPace({ G: { s: 4, n: 3 } }, 'G', 2).G
    expect(a.s).toBeCloseTo(3.2)
    expect(a.n).toBe(4)
  })
  it('lists the slowest of the round', () => {
    expect(slowest([{ key: 'G', s: 1 }, { key: 'C', s: 4 }, { key: 'C', s: 2 }, { key: 'D', s: 2 }], 2)).toEqual([{ key: 'C', s: 3 }, { key: 'D', s: 2 }])
  })
})

describe('exercise catalog', () => {
  it('unique ids, lessons that exist and goals above the start', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length)
    for (const e of EXERCISES) {
      expect(e.measure.goal).toBeGreaterThan(e.measure.start)
      if (e.after) expect(lessonById(e.after), e.id).toBeTruthy()
    }
  })
  it('every ladder has a short lap, in whole bars, with the goal as its bpm', () => {
    for (const e of EXERCISES) if (e.type === 'ladder') for (const v of e.variants ?? [undefined]) {
      const c = chartOf(e, v?.id)
      expect(c.beats % c.meter, e.id).toBe(0)
      expect((c.beats * 60) / e.measure.start, e.id).toBeLessThanOrEqual(20)
      expect(c.bpm).toBe(e.measure.goal)
      expect(c.events.length).toBeGreaterThanOrEqual(12)
      if (e.type === 'ladder') expect(e.hear).toBeGreaterThanOrEqual(e.measure.goal)
    }
  })
  it('the spider is one note per click, as the lesson teaches, with the metronome instead of drums', () => {
    const drill = chartOf(EXERCISES.find((e) => e.id === 'spider') as Parameters<typeof chartOf>[0])
    const step = lessonById('spider')!.steps.find((s) => s.t === 'play')!
    expect(drill.events.map((e) => e.beat)).toEqual(drill.events.map((_, i) => i))
    expect(drill.drums).toBe('none')
    expect(step.t === 'play' && step.chart.events.map((e) => [e.beat, e.notes])).toEqual(drill.events.map((e) => [e.beat, e.notes]))
  })
  it('the five shapes only have notes of the A minor pentatonic', () => {
    const e = EXERCISES.find((x) => x.id === 'pentatonic')!
    for (const v of e.variants!) for (const { notes } of v.chart!.events) expect([9, 0, 2, 4, 7], `shape ${v.id} ${JSON.stringify(notes)}`).toContain(noteMidi(notes[0]) % 12)
  })
})

describe('setlist', () => {
  const chords = Object.fromEntries(['Em', 'E', 'Am', 'G', 'D', 'C'].map((c) => [c, { level: 3, last: now }]))
  const lessons = Object.fromEntries(['fretboard-map', 'downstrokes', 'gallop', 'show-garage'].map((k) => [k, { status: 'done' as const, picks: 2, at: 1 }]))
  const s: Save = { ...EMPTY, started: true, chords, lessons }
  const ids = (x: Save) => setlist(x, 0, now).map((i) => i.id)
  it('a beginner only gets what they can already do', () => {
    const l = ids({ ...EMPTY, started: true })
    expect(l[0]).toBe('tune')
    expect(l).toContain('spider')
    expect(l).not.toContain('gallop')
    expect(l).not.toContain('cards')
  })
  it('picks the weakest or the longest idle', () => {
    const strong = (id: string, days: number) => [T(EXERCISES.find((e) => e.id === id)!.measure.goal, { at: now - days * 864e5 })]
    const drills = { spider: strong('spider', 0), alternate: strong('alternate', 0), gallop: strong('gallop', 13), gate: strong('open-gate', 0), notes: strong('notes', 0) }
    expect(ids({ ...s, drills })).toContain('gallop')
    const weakAlternate = { ...drills, gallop: strong('gallop', 0), alternate: [T(50, { at: now })] }
    expect(ids({ ...s, drills: weakAlternate })).toContain('alternate')
  })
  it('does not repeat an exercise, and every route points to something that exists', () => {
    const l = setlist(s, 0, now)
    expect(new Set(l.map((i) => i.id)).size).toBe(l.length)
    for (const i of l) if (i.route[0] === 'practice' && i.route[1] !== 'tuner') expect(EXERCISES.some((e) => e.id === i.route[1]), i.route.join('/')).toBe(true)
  })
})

describe('saved data', () => {
  it('an old backup, without the new fields, still gets in', () => {
    const { drills: _t, paces: _r, ...old } = EMPTY
    const s = readBackup(JSON.stringify({ ...old, fans: 7, changes: { 'E / Em': 34 } }))
    expect(s).toMatchObject({ fans: 7, drills: {}, paces: {}, changes: { 'E / Em': 34 } })
  })
  it('a new backup goes and comes back, and a broken attempt stays out', () => {
    const t = T(85, { at: 5, hits: [28, 32] })
    expect(readBackup(JSON.stringify({ ...EMPTY, drills: { spider: [t] } })).drills).toEqual({ spider: [t] })
    expect(cleanDrills({ spider: [t, null, { v: 'x' }], gallop: 5, punk: [{ at: 1, v: 2, judgedBy: 'guess' }] })).toEqual({ spider: [t] })
    expect(() => readBackup(JSON.stringify({ ...EMPTY, drills: [] }))).toThrow()
  })
  it('a full history fits in the browser with room to spare', () => {
    const filled = Array.from({ length: LIMIT }, () => T(120, { at: now, hits: [28, 32], detail: { chords: 6 } }))
    const keys = [...EXERCISES.flatMap((e) => (e.variants ?? [undefined]).map((v) => drillKey(e.id, v?.id))), ...Array.from({ length: 30 }, (_, i) => `changes:${i}`)]
    expect(JSON.stringify(Object.fromEntries(keys.map((c) => [c, filled]))).length).toBeLessThan(250_000)
  })
})
