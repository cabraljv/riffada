import { describe, expect, it } from 'vitest'
import { TROPHIES } from '../src/data/rewards'
import { exercise, markKnown, lesson, song, unmarkKnown, time, theory, chordChange } from '../src/rules/earnings'
import { learnChords, rust, playedChord } from '../src/rules/memory'
import { earnedTrophies, grantAwards } from '../src/rules/awards'
import { EMPTY } from '../src/state/progress'
import type { Save } from '../src/types/save'

/** Uma data longe de hoje, para quebrar se alguma regra olhar o relógio em vez da hora que recebeu. */
const NOW = new Date(2031, 4, 10, 20).getTime()
const DAY = 864e5
const freeze = <T,>(x: T): T => {
  if (x && typeof x === 'object') Object.values(Object.freeze(x)).forEach(freeze)
  return x
}
/** Congelado: regra que mexer no que recebeu estoura aqui. */
const given = (p: Partial<Save>): Save => freeze(structuredClone({ ...EMPTY, ...p }))

describe('memória dos acordes', () => {
  it('quanto mais firme o acorde, mais tempo ele aguenta parado', () => {
    const still = (days: number) => [0, 1, 2, 3, 4, 5, 9].map((level) => rust({ level, last: NOW - days * DAY }, NOW) >= 1)
    expect(still(1)).toEqual([true, false, false, false, false, false, false])
    expect(still(7)).toEqual([true, true, true, true, false, false, false])
    expect(still(30)).toEqual([true, true, true, true, true, true, true])
  })
  it('tocar limpo sobe uma vez por dia, errar desce sempre', () => {
    const yesterday = { level: 2, last: NOW - DAY }
    const leveledUp = playedChord(yesterday, true, NOW)
    expect(leveledUp).toEqual({ level: 3, last: NOW })
    expect(playedChord(leveledUp, true, NOW + 60_000)).toEqual({ level: 3, last: NOW + 60_000 })
    expect(playedChord(leveledUp, false, NOW + 60_000)).toEqual({ level: 2, last: NOW + 60_000 })
  })
  it('aprender não mexe em quem já estava', () => {
    const { chords } = given({ chords: { Em: { level: 4, last: 1 } } })
    expect(learnChords(chords, ['Em', 'G'], 1, NOW)).toEqual({ Em: { level: 4, last: 1 }, G: { level: 1, last: NOW } })
  })
})

describe('quanto rende', () => {
  const l = { id: 'x', teaches: ['Em'] }
  it('lição: primeira vez, repetição e show', () => {
    const fresh = given({})
    const a = lesson(fresh, l, 1, NOW)
    expect(a).toEqual({ changes: { lessons: { x: { status: 'done', picks: 3, at: NOW } }, chords: { Em: { level: 1, last: NOW } } }, reward: { fans: 120, picks: 3, first: true } })
    const b = lesson(given(a.changes), l, 0, NOW + 1)
    expect(b.reward).toEqual({ fans: 20, picks: 1, first: false })
    expect(b.changes.lessons!.x).toEqual({ status: 'done', picks: 3, at: NOW + 1 })
    expect(lesson(fresh, { ...l, show: true }, 1, NOW).reward.fans).toBe(240)
  })
  it('música', () => expect([0, 0.6, 1].map((n) => song(n).fans)).toEqual([30, 40, 50]))
  it('theory: aula nova, repetida e laboratório', () => {
    const a = theory(given({}), 'x', 1, NOW)
    expect(a).toEqual({ changes: { theory: { x: { picks: 3, at: NOW } } }, reward: { fans: 110, picks: 3, first: true } })
    expect(theory(given(a.changes), 'x', 1, NOW).reward).toEqual({ fans: 25, picks: 3, first: false })
    expect(theory(given({}), null, 1, NOW)).toEqual({ changes: {}, reward: { fans: 25, picks: 3, first: false } })
  })
  it('change: só o recorde muda o que está guardado', () => {
    const s = given({ changes: { 'A / D': 20 } })
    expect(chordChange(s, 'A / D', 20)).toEqual({ changes: {}, isRecord: false, fans: 10 })
    expect(chordChange(s, 'A / D', 21)).toEqual({ changes: { changes: { 'A / D': 21 } }, isRecord: true, fans: 21 })
  })
  it('exercício: guarda a tentativa e paga mais por recorde', () => {
    const t = { at: NOW, v: 80, judgedBy: 'mic' as const }
    const a = exercise(given({}), 'spider', t)
    expect(a).toEqual({ changes: { drills: { spider: [t] } }, feat: 'first', fans: 15 })
    expect(exercise(given(a.changes), 'spider', { ...t, v: 81 })).toMatchObject({ feat: 'record', fans: 20 })
  })
  it('tempo: a meta sai uma vez no dia, e o minuto que fecha o dia manda conferir', () => {
    const s = given({ goal: 2 })
    expect(time(s, 59, NOW)).toEqual({ changes: { days: { '2031-05-10': 59 } }, goal: false, check: false })
    expect(time(s, 60, NOW)).toMatchObject({ goal: false, check: true })
    const struckAt = time(s, 120, NOW)
    expect(struckAt).toEqual({ changes: { days: { '2031-05-10': 120 }, goalsMet: { '2031-05-10': true } }, goal: true, check: true })
    expect(time(given({ goal: 2, ...struckAt.changes }), 60, NOW)).toMatchObject({ goal: false, check: false })
    expect(time(given({ goal: 2, ...struckAt.changes }), 120, NOW + DAY).goal).toBe(true)
  })
  it('dizer que não sabe desfaz o que dizer que sabe fez', () => {
    const s = given({})
    const knows = markKnown(s, ['meet-guitar', 'tune'], NOW)
    expect(Object.keys(knows.lessons)).toEqual(['meet-guitar', 'tune'])
    expect(unmarkKnown(freeze(unmarkKnown(freeze(knows), 'tune')), 'meet-guitar')).toEqual({ lessons: {}, chords: {} })
  })
})

describe('prêmios', () => {
  it('todo troféu tem a sua condição, e só ele', () => expect(Object.keys(earnedTrophies(EMPTY, NOW)).sort()).toEqual(TROPHIES.map((t) => t.id).sort()))
  it('a sequência de dias conta a partir da hora recebida', () => {
    const s = given({ days: { '2031-05-08': 60, '2031-05-09': 60, '2031-05-10': 60 } })
    expect(earnedTrophies(s, NOW).streak3).toBe(true)
    expect(earnedTrophies(s, NOW + 2 * DAY).streak3).toBe(false)
  })
  it('soma os fãs e devolve só o que é novo, na ordem em que a tela mostra', () => {
    const s = given({ fans: 390, trophies: { five: 1 }, chords: Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((c) => [c, { level: 1, last: 1 }])), changes: { x: 30 } })
    const { changes, awards } = grantAwards(s, 110, NOW)
    expect(changes).toEqual({ fans: 500, trophies: { five: 1, change30: NOW } })
    expect(awards.map((p) => p.type)).toEqual(['level', 'guitar', 'trophy'])
    expect(grantAwards(given({ ...s, ...changes }), 0, NOW + 1)).toEqual({ changes, awards: [] })
  })
})
