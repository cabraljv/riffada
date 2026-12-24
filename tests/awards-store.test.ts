import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LESSONS } from '../src/data/curriculum'
import { GUITARS, RANKS, TROPHIES } from '../src/data/rewards'
import { THEORY } from '../src/data/theory'
import { t } from '../src/i18n'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'

/**
 * What each action of the store pays and saves, seen from outside. It was written before the rules left the store, to
 * prove that nothing changed. The numbers are literal on purpose: changing one changes the game for who already plays.
 */
const NOW = new Date(2026, 11, 23, 20).getTime()
const DAY = 864e5
const TODAY = '2026-12-23'
const s = () => useStore.getState()
const put = (p: Partial<typeof EMPTY>) => s().restore({ ...EMPTY, started: true, ...p })
/** Levels and guitars come with the name the person reads. */
const notices = () => s().notices.map((a) =>
  a.type === 'trophy' ? `trophy:${a.trophy.id}`
  : a.type === 'goal' ? `goal:${a.fans}`
  : a.type === 'level' ? `level:${a.level} ${t.rewards.ranks[a.level - 1]}`
  : `guitar:${a.guitar} ${t.rewards.guitars[a.guitar]}`)
const done = { status: 'done' as const, picks: 2, at: 1 }
const chords = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`x${i}`, { level: 1, last: 1 }]))
const streak = (n: number, seconds = 60) => Object.fromEntries(Array.from({ length: n }, (_, i) => {
  const d = new Date(2026, 11, 23 - i, 12)
  return [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, seconds]
}))
/** An action that pays no fans and only checks the awards. */
const check = () => s().begin([])

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  put({})
})
afterEach(() => vi.useRealTimers())

describe('lesson', () => {
  it('the first time pays per pick, and repeating pays a quarter', () => {
    expect(s().finishLesson('tune', 0.9)).toEqual({ fans: 120, picks: 3, first: true })
    expect(s().finishLesson('tune', 0.9)).toEqual({ fans: 30, picks: 3, first: false })
    expect(s().finishLesson('fretboard-map', 0.6)).toEqual({ fans: 100, picks: 2, first: true })
    expect(s().finishLesson('meet-guitar', 0)).toEqual({ fans: 80, picks: 1, first: true })
    expect(s().fans).toBe(330)
  })
  it('picks change at 0.55 and 0.85', () => {
    expect([0.549, 0.55, 0.849, 0.85].map((n) => s().finishSong(n).picks)).toEqual([1, 2, 2, 3])
  })
  it('a show pays double', () => {
    const show = LESSONS.find((l) => l.show)!
    expect(s().finishLesson(show.id, 1).fans).toBe(240)
    expect(s().finishLesson(show.id, 0).fans).toBe(40)
  })
  it('keeps the best picks and the time of the last run', () => {
    s().finishLesson('tune', 1)
    vi.setSystemTime(NOW + 5)
    s().finishLesson('tune', 0)
    expect(s().lessons.tune).toEqual({ status: 'done', picks: 3, at: NOW + 5 })
  })
  it('one the person said they knew still pays as the first time', () => {
    s().toggleKnown('tune')
    expect(s().finishLesson('tune', 1)).toEqual({ fans: 120, picks: 3, first: true })
  })
  it('teaches the chords without touching the ones already there', () => {
    const l = LESSONS.find((x) => (x.teaches?.length ?? 0) >= 1)!
    const previous = { level: 4, last: 7 }
    put({ chords: { [l.teaches![0]]: previous } })
    s().finishLesson(l.id, 1)
    expect(s().chords[l.teaches![0]]).toEqual(previous)
    put({})
    s().finishLesson(l.id, 1)
    expect(s().chords).toEqual(Object.fromEntries(l.teaches!.map((c) => [c, { level: 1, last: NOW }])))
  })
})

describe('I know this one', () => {
  const l = LESSONS.find((x) => (x.teaches?.length ?? 0) >= 1)!
  it('marks, teaches at level 2, and unmarking forgets the chords without checking awards', () => {
    s().toggleKnown(l.id)
    expect(s().lessons[l.id]).toEqual({ status: 'known', picks: 0, at: NOW })
    expect(s().chords[l.teaches![0]]).toEqual({ level: 2, last: NOW })
    useStore.setState({ days: streak(3) })
    s().toggleKnown(l.id)
    expect(s().lessons).toEqual({})
    expect(s().chords).toEqual({})
    expect(notices()).toEqual([])
    s().toggleKnown(l.id)
    expect(notices()).toEqual(['trophy:streak3'])
    expect(s().fans).toBe(0)
  })
  it('on arrival marks several, without replacing the one already there', () => {
    put({ started: false, lessons: { [l.id]: done } })
    s().begin([l.id, 'tune', 'missing'])
    expect(s().started).toBe(true)
    expect(s().lessons).toEqual({ [l.id]: done, tune: { status: 'known', picks: 0, at: NOW }, missing: { status: 'known', picks: 0, at: NOW } })
    expect(s().chords[l.teaches![0]]).toEqual({ level: 2, last: NOW })
    expect(notices()).toEqual(['trophy:first'])
  })
})

describe('chord memory', () => {
  const play = (level: number, last: number, clean: boolean) => {
    put({ chords: { Em: { level, last } } })
    s().practiced('Em', clean)
    return s().chords.Em
  }
  it('climbs one level per day, up to 5', () => {
    expect(play(2, NOW - DAY, true)).toEqual({ level: 3, last: NOW })
    expect(play(2, NOW - 60_000, true)).toEqual({ level: 2, last: NOW })
    expect(play(5, NOW - DAY, true).level).toBe(5)
  })
  it('the day turns at midnight where the person is, not 24 hours later', () => {
    vi.setSystemTime(new Date(2026, 11, 23, 0, 5))
    expect(play(2, new Date(2026, 11, 22, 23, 55).getTime(), true).level).toBe(3)
  })
  it('a mistake always steps down, to 0 at the lowest', () => {
    expect(play(2, NOW - 60_000, false)).toEqual({ level: 1, last: NOW })
    expect(play(0, NOW - DAY, false).level).toBe(0)
  })
  it('a chord the person has not learned stays out, and nothing pays fans', () => {
    s().practiced('F', true)
    expect(s().chords).toEqual({})
    expect(s().fans).toBe(0)
  })
})

describe('changes, songs, theory and exercises', () => {
  it('a change pays half, up to 30, plus 10 for a record', () => {
    expect(s().recordChange('A / D', 25)).toEqual({ isRecord: true, fans: 23 })
    expect(s().recordChange('A / D', 25)).toEqual({ isRecord: false, fans: 13 })
    expect(s().recordChange('A / D', 90)).toEqual({ isRecord: true, fans: 40 })
    expect(s().recordChange('A / D', 10)).toEqual({ isRecord: false, fans: 5 })
    expect(s().recordChange('E / A', 0)).toEqual({ isRecord: false, fans: 0 })
    expect(s().changes).toEqual({ 'A / D': 90 })
    expect(s().fans).toBe(81)
  })
  it('a song always pays the same', () => {
    expect([0, 0.6, 1, 1].map((n) => s().finishSong(n))).toEqual([
      { fans: 30, picks: 1, first: true }, { fans: 40, picks: 2, first: true },
      { fans: 50, picks: 3, first: true }, { fans: 50, picks: 3, first: true },
    ])
    expect(s().fans).toBe(170)
  })
  it('theory pays more the first time, and the lab saves nothing', () => {
    const { id } = THEORY[0]
    expect(s().finishTheory(id, 1)).toEqual({ fans: 110, picks: 3, first: true })
    vi.setSystemTime(NOW + 5)
    expect(s().finishTheory(id, 0)).toEqual({ fans: 15, picks: 1, first: false })
    expect(s().theory).toEqual({ [id]: { picks: 3, at: NOW + 5 } })
    expect(s().finishTheory(null, 0.6)).toEqual({ fans: 20, picks: 2, first: false })
    expect(Object.keys(s().theory)).toEqual([id])
    expect(s().fans).toBe(145)
  })
  it('an exercise pays 10, 15 on the first try and 20 for a record', () => {
    const attempt = (v: number, award?: boolean) => s().logAttempt('spider', { v, judgedBy: 'mic' }, award)
    expect(attempt(70)).toEqual({ feat: 'first', fans: 15 })
    expect(attempt(60)).toEqual({ feat: null, fans: 10 })
    expect(attempt(80)).toEqual({ feat: 'record', fans: 20 })
    expect(attempt(90, false)).toEqual({ feat: 'record', fans: 0 })
    expect(s().fans).toBe(45)
    expect(s().drills.spider.at(-1)).toEqual({ v: 90, judgedBy: 'mic', at: NOW })
  })
  it('with no award, the attempt does not check trophies', () => {
    useStore.setState({ days: streak(3) })
    s().logAttempt('spider', { v: 70, judgedBy: 'mic' }, false)
    expect(notices()).toEqual([])
    s().logAttempt('spider', { v: 70, judgedBy: 'mic' })
    expect(notices()).toEqual(['trophy:streak3'])
  })
})

describe('practice time', () => {
  it('reaching the goal pays 50 once a day', () => {
    put({ goal: 15 })
    s().addSeconds(899)
    expect(s().fans).toBe(0)
    s().addSeconds(1)
    expect(s().goalsMet).toEqual({ [TODAY]: true })
    expect(notices()).toEqual(['goal:50'])
    s().addSeconds(900)
    expect(s().fans).toBe(50)
    expect(s().days).toEqual({ [TODAY]: 1800 })
  })
  it('the goal notice comes before what it unlocked', () => {
    put({ goal: 1, fans: 140, days: streak(3) })
    s().addSeconds(5)
    expect(notices()).toEqual(['goal:50', 'level:2 Garage band', 'trophy:streak3'])
  })
  it('only checks the streak when it passes one minute', () => {
    const { [TODAY]: _today, ...before } = streak(3)
    put({ days: before })
    s().addSeconds(59)
    expect(notices()).toEqual([])
    s().addSeconds(1)
    expect(notices()).toEqual(['trophy:streak3'])
    put({ days: { ...streak(3), [TODAY]: 60 } })
    s().addSeconds(5)
    expect(notices()).toEqual([])
  })
})

describe('levels and guitars', () => {
  it('announces each level on reaching it, at the exact count', () => {
    for (const [i, fans] of RANKS.entries()) {
      if (!i) continue
      const name = t.rewards.ranks[i]
      expect(name, `level ${i + 1}`).toBeTruthy()
      put({ fans: fans - 31 })
      s().finishSong(0)
      expect(notices().filter((a) => a.startsWith('level')), name).toEqual([])
      put({ fans: fans - 30 })
      s().finishSong(0)
      expect(notices(), name).toContain(`level:${i + 1} ${name}`)
    }
  })
  it('announces each guitar on unlocking it, and only once', () => {
    for (const g of GUITARS.filter((x) => x.fans)) {
      const notice = `guitar:${g.id} ${t.rewards.guitars[g.id]}`
      put({ fans: g.fans - 30 })
      s().finishSong(0)
      expect(notices(), g.id).toContain(notice)
      s().finishSong(0)
      expect(notices().filter((a) => a === notice)).toHaveLength(1)
    }
  })
  it('skipping several levels announces only the last one, but every guitar; level, guitar and trophy in this order', () => {
    put({ fans: 390, goal: 1, days: { [TODAY]: 30 }, lessons: { tune: done } })
    useStore.setState({ fans: 1190 })
    s().finishSong(1)
    expect(notices()).toEqual(['level:4 Opening act', 'guitar:thunder Thunderstorm', 'trophy:first'])
  })
  it('notices pile up, each with its own number, and leave one by one', () => {
    put({ fans: 390, lessons: { tune: done } })
    s().finishSong(1)
    const [a, b, ...rest] = s().notices
    expect(rest).toEqual([])
    expect(b.id).toBeGreaterThan(a.id)
    s().dismiss(a.id)
    expect(s().notices).toEqual([b])
  })
})

describe('trophies', () => {
  const song = { id: 'm', title: '', artist: '', text: '', bpm: 90, strum: 'down4', beats: 4, at: 1 }
  const lessonsFor = Object.fromEntries(LESSONS.map((l) => [l.id, { status: 'known' as const, picks: 0, at: 1 }]))
  const theory = (n: number) => Object.fromEntries(THEORY.slice(0, n).map((l) => [l.id, { picks: 1, at: 1 }]))
  const { [LESSONS[0].id]: _one, ...almostAll } = lessonsFor
  /** For each trophy: what falls just short and what is enough. */
  const CASES: Record<string, [Partial<typeof EMPTY>, Partial<typeof EMPTY>]> = {
    first: [{ lessons: { tune: { ...done, status: 'known' } } }, { lessons: { tune: done } }],
    streak3: [{ days: streak(2) }, { days: streak(3) }],
    streak7: [{ days: streak(6) }, { days: streak(7) }],
    streak30: [{ days: streak(29) }, { days: streak(30) }],
    five: [{ chords: chords(4) }, { chords: chords(5) }],
    ten: [{ chords: chords(9) }, { chords: chords(10) }],
    change30: [{ changes: { a: 29, b: 1 } }, { changes: { a: 30, b: 1 } }],
    change60: [{ changes: { a: 59 } }, { changes: { a: 60 } }],
    flawless: [{ lessons: { tune: done } }, { lessons: { tune: { ...done, picks: 3 } } }],
    theory5: [{ theory: theory(4) }, { theory: theory(5) }],
    theory: [{ theory: theory(THEORY.length - 1) }, { theory: theory(THEORY.length) }],
    imported: [{}, { songs: [song] }],
    hours: [{ days: { '2020-01-01': 35_999 } }, { days: { '2020-01-01': 20_000, '2020-02-01': 16_000 } }],
    vest: [{ lessons: almostAll }, { lessons: lessonsFor }],
  }
  it('every trophy has a case here', () => expect(Object.keys(CASES).sort()).toEqual(TROPHIES.map((x) => x.id).sort()))
  it.each(Object.entries(CASES))('%s', (id, [missing, enough]) => {
    put(missing)
    check()
    expect(notices()).not.toContain(`trophy:${id}`)
    expect(s().trophies[id]).toBeUndefined()
    put(enough)
    check()
    expect(notices()).toContain(`trophy:${id}`)
    expect(s().trophies[id]).toBe(NOW)
  })
  it('once won, it keeps its date and is not announced again, even if the condition is lost', () => {
    put({ days: streak(3), trophies: { streak3: 5 } })
    check()
    expect(notices()).toEqual([])
    useStore.setState({ days: {} })
    check()
    expect(s().trophies).toEqual({ streak3: 5 })
  })
  it('no practice yet today does not break the streak', () => {
    const { [TODAY]: _today, ...yesterday } = streak(4)
    put({ days: yesterday })
    check()
    expect(notices()).toEqual(['trophy:streak3'])
  })
  it('importing checks right away; editing and deleting do not', () => {
    s().saveSong(song)
    expect(notices()).toEqual(['trophy:imported'])
    useStore.setState({ days: streak(3) })
    s().editSong('m', { title: 'x' })
    s().removeSong('m')
    expect(notices()).toEqual(['trophy:imported'])
    expect(s().songs).toEqual([])
  })
})
