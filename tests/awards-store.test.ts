import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LESSONS } from '../src/data/curriculum'
import { GUITARS, RANKS, TROPHIES } from '../src/data/rewards'
import { THEORY } from '../src/data/theory'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'

/**
 * O que cada ação do store paga e grava, visto de fora. Foi escrito antes de as regras saírem do store, para provar
 * que nada mudou. Os números são de propósito literais: mudar um deles muda o jogo de quem já usa.
 */
const NOW = new Date(2026, 11, 23, 20).getTime()
const DAY = 864e5
const TODAY = '2026-12-23'
const s = () => useStore.getState()
const put = (p: Partial<typeof EMPTY>) => s().restore({ ...EMPTY, started: true, ...p })
const notices = () => s().notices.map((a) => (a.type === 'trophy' ? `trophy:${a.trophy.id}` : a.type === 'goal' ? `goal:${a.fans}` : `${a.type}:${a.name}`))
const done = { status: 'done' as const, picks: 2, at: 1 }
const chords = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`x${i}`, { level: 1, last: 1 }]))
const streak = (n: number, seconds = 60) => Object.fromEntries(Array.from({ length: n }, (_, i) => {
  const d = new Date(2026, 11, 23 - i, 12)
  return [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, seconds]
}))
/** Uma ação que paga zero fãs e só confere os prêmios. */
const check = () => s().begin([])

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  put({})
})
afterEach(() => vi.useRealTimers())

describe('lição', () => {
  it('a primeira vez paga por palheta, e repetir paga um quarto', () => {
    expect(s().finishLesson('tune', 0.9)).toEqual({ fans: 120, picks: 3, first: true })
    expect(s().finishLesson('tune', 0.9)).toEqual({ fans: 30, picks: 3, first: false })
    expect(s().finishLesson('fretboard-map', 0.6)).toEqual({ fans: 100, picks: 2, first: true })
    expect(s().finishLesson('meet-guitar', 0)).toEqual({ fans: 80, picks: 1, first: true })
    expect(s().fans).toBe(330)
  })
  it('as palhetas viram em 0,55 e 0,85', () => {
    expect([0.549, 0.55, 0.849, 0.85].map((n) => s().finishSong(n).picks)).toEqual([1, 2, 2, 3])
  })
  it('show paga em dobro', () => {
    const show = LESSONS.find((l) => l.show)!
    expect(s().finishLesson(show.id, 1).fans).toBe(240)
    expect(s().finishLesson(show.id, 0).fans).toBe(40)
  })
  it('guarda a melhor palheta e a hora da última vez', () => {
    s().finishLesson('tune', 1)
    vi.setSystemTime(NOW + 5)
    s().finishLesson('tune', 0)
    expect(s().lessons.tune).toEqual({ status: 'done', picks: 3, at: NOW + 5 })
  })
  it('a que a pessoa disse que sabia ainda paga como primeira', () => {
    s().toggleKnown('tune')
    expect(s().finishLesson('tune', 1)).toEqual({ fans: 120, picks: 3, first: true })
  })
  it('ensina os acordes sem mexer nos que já existem', () => {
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

describe('já sei', () => {
  const l = LESSONS.find((x) => (x.teaches?.length ?? 0) >= 1)!
  it('marca, ensina no nível 2, e desmarcar esquece os acordes sem conferir prêmio', () => {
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
  it('na chegada marca várias, sem trocar a que já estava', () => {
    put({ started: false, lessons: { [l.id]: done } })
    s().begin([l.id, 'tune', 'missing'])
    expect(s().started).toBe(true)
    expect(s().lessons).toEqual({ [l.id]: done, tune: { status: 'known', picks: 0, at: NOW }, 'missing': { status: 'known', picks: 0, at: NOW } })
    expect(s().chords[l.teaches![0]]).toEqual({ level: 2, last: NOW })
    expect(notices()).toEqual(['trophy:first'])
  })
})

describe('memória dos acordes', () => {
  const play = (level: number, last: number, clean: boolean) => {
    put({ chords: { Em: { level, last } } })
    s().practiced('Em', clean)
    return s().chords.Em
  }
  it('sobe um nível por dia, até 5', () => {
    expect(play(2, NOW - DAY, true)).toEqual({ level: 3, last: NOW })
    expect(play(2, NOW - 60_000, true)).toEqual({ level: 2, last: NOW })
    expect(play(5, NOW - DAY, true).level).toBe(5)
  })
  it('o dia vira à meia-noite da pessoa, não 24 horas depois', () => {
    vi.setSystemTime(new Date(2026, 11, 23, 0, 5))
    expect(play(2, new Date(2026, 11, 22, 23, 55).getTime(), true).level).toBe(3)
  })
  it('erro desce sempre, até 0', () => {
    expect(play(2, NOW - 60_000, false)).toEqual({ level: 1, last: NOW })
    expect(play(0, NOW - DAY, false).level).toBe(0)
  })
  it('acorde que a pessoa não aprendeu não entra, e nada paga fãs', () => {
    s().practiced('F', true)
    expect(s().chords).toEqual({})
    expect(s().fans).toBe(0)
  })
})

describe('trocas, músicas, teoria e exercícios', () => {
  it('troca paga metade até 30, mais 10 no recorde', () => {
    expect(s().recordChange('A / D', 25)).toEqual({ isRecord: true, fans: 23 })
    expect(s().recordChange('A / D', 25)).toEqual({ isRecord: false, fans: 13 })
    expect(s().recordChange('A / D', 90)).toEqual({ isRecord: true, fans: 40 })
    expect(s().recordChange('A / D', 10)).toEqual({ isRecord: false, fans: 5 })
    expect(s().recordChange('E / A', 0)).toEqual({ isRecord: false, fans: 0 })
    expect(s().changes).toEqual({ 'A / D': 90 })
    expect(s().fans).toBe(81)
  })
  it('música paga sempre igual', () => {
    expect([0, 0.6, 1, 1].map((n) => s().finishSong(n))).toEqual([
      { fans: 30, picks: 1, first: true }, { fans: 40, picks: 2, first: true },
      { fans: 50, picks: 3, first: true }, { fans: 50, picks: 3, first: true },
    ])
    expect(s().fans).toBe(170)
  })
  it('teoria paga mais na primeira vez, e o laboratório não guarda nada', () => {
    const { id } = THEORY[0]
    expect(s().finishTheory(id, 1)).toEqual({ fans: 110, picks: 3, first: true })
    vi.setSystemTime(NOW + 5)
    expect(s().finishTheory(id, 0)).toEqual({ fans: 15, picks: 1, first: false })
    expect(s().theory).toEqual({ [id]: { picks: 3, at: NOW + 5 } })
    expect(s().finishTheory(null, 0.6)).toEqual({ fans: 20, picks: 2, first: false })
    expect(Object.keys(s().theory)).toEqual([id])
    expect(s().fans).toBe(145)
  })
  it('exercício paga 10, 15 na estreia e 20 no recorde', () => {
    const t = (v: number, award?: boolean) => s().logAttempt('spider', { v, judgedBy: 'mic' }, award)
    expect(t(70)).toEqual({ feat: 'first', fans: 15 })
    expect(t(60)).toEqual({ feat: null, fans: 10 })
    expect(t(80)).toEqual({ feat: 'record', fans: 20 })
    expect(t(90, false)).toEqual({ feat: 'record', fans: 0 })
    expect(s().fans).toBe(45)
    expect(s().drills.spider.at(-1)).toEqual({ v: 90, judgedBy: 'mic', at: NOW })
  })
  it('sem prêmio, a tentativa não confere troféu', () => {
    useStore.setState({ days: streak(3) })
    s().logAttempt('spider', { v: 70, judgedBy: 'mic' }, false)
    expect(notices()).toEqual([])
    s().logAttempt('spider', { v: 70, judgedBy: 'mic' })
    expect(notices()).toEqual(['trophy:streak3'])
  })
})

describe('tempo de treino', () => {
  it('bater a meta paga 50 uma vez por dia', () => {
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
  it('o aviso da meta vem antes do que ela liberou', () => {
    put({ goal: 1, fans: 140, days: streak(3) })
    s().addSeconds(5)
    expect(notices()).toEqual(['goal:50', 'level:Banda de garagem', 'trophy:streak3'])
  })
  it('só confere a sequência ao passar de um minuto', () => {
    const { [TODAY]: _hoje, ...before } = streak(3)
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

describe('níveis e guitarras', () => {
  it('avisa cada nível ao chegar nele, na conta exata', () => {
    for (const r of RANKS.slice(1)) {
      put({ fans: r.fans - 31 })
      s().finishSong(0)
      expect(notices().filter((a) => a.startsWith('level')), r.name).toEqual([])
      put({ fans: r.fans - 30 })
      s().finishSong(0)
      expect(notices(), r.name).toContain(`level:${r.name}`)
    }
  })
  it('avisa cada guitarra ao liberar, e só uma vez', () => {
    for (const g of GUITARS.filter((x) => x.fans)) {
      put({ fans: g.fans - 30 })
      s().finishSong(0)
      expect(notices(), g.name).toContain(`guitar:${g.name}`)
      s().finishSong(0)
      expect(notices().filter((a) => a === `guitar:${g.name}`)).toHaveLength(1)
    }
  })
  it('pulando vários níveis avisa só o último, mas todas as guitarras; nível, guitarra e troféu nesta ordem', () => {
    put({ fans: 390, goal: 1, days: { [TODAY]: 30 }, lessons: { tune: done } })
    useStore.setState({ fans: 1190 })
    s().finishSong(1)
    expect(notices()).toEqual(['level:Banda de abertura', 'guitar:Trovoada', 'trophy:first'])
  })
  it('os avisos se somam, com número próprio, e saem um a um', () => {
    put({ fans: 390, lessons: { tune: done } })
    s().finishSong(1)
    const [a, b, ...rest] = s().notices
    expect(rest).toEqual([])
    expect(b.id).toBeGreaterThan(a.id)
    s().dismiss(a.id)
    expect(s().notices).toEqual([b])
  })
})

describe('troféus', () => {
  const song = { id: 'm', title: '', artist: '', text: '', bpm: 90, strum: 'down4', beats: 4, at: 1 }
  const lessonsFor = Object.fromEntries(LESSONS.map((l) => [l.id, { status: 'known' as const, picks: 0, at: 1 }]))
  const theory = (n: number) => Object.fromEntries(THEORY.slice(0, n).map((l) => [l.id, { picks: 1, at: 1 }]))
  const { [LESSONS[0].id]: _uma, ...almostAll } = lessonsFor
  /** Para cada troféu: o que falta por pouco e o que basta. */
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
  it('todo troféu tem um caso aqui', () => expect(Object.keys(CASES).sort()).toEqual(TROPHIES.map((t) => t.id).sort()))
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
  it('ganho uma vez, fica com a data e não avisa de novo, mesmo perdendo a condição', () => {
    put({ days: streak(3), trophies: { streak3: 5 } })
    check()
    expect(notices()).toEqual([])
    useStore.setState({ days: {} })
    check()
    expect(s().trophies).toEqual({ streak3: 5 })
  })
  it('hoje sem treino ainda não quebra a sequência', () => {
    const { [TODAY]: _hoje, ...yesterday } = streak(4)
    put({ days: yesterday })
    check()
    expect(notices()).toEqual(['trophy:streak3'])
  })
  it('importar confere na hora; editar e apagar, não', () => {
    s().saveSong(song)
    expect(notices()).toEqual(['trophy:imported'])
    useStore.setState({ days: streak(3) })
    s().editSong('m', { title: 'x' })
    s().removeSong('m')
    expect(notices()).toEqual(['trophy:imported'])
    expect(s().songs).toEqual([])
  })
})
