import { describe, expect, it } from 'vitest'
import { chartOf, drillKey, EXERCISES } from '../src/data/exercises'
import { lessonById } from '../src/data/curriculum'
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

describe('histórico', () => {
  it('respeita o limite, mas nunca joga fora um recorde', () => {
    let l: Attempt[] = []
    for (let i = 0; i < LIMIT * 3; i++) l = keepAttempt(l, T(i === 2 ? 150 : 60 + (i % 5), { at: i, judgedBy: i === 3 ? 'free' : 'mic' }))
    expect(l).toHaveLength(LIMIT)
    expect(summary(l, 'mic').best?.v).toBe(150)
    expect(summary(l, 'free').total).toBe(1)
    expect(l[l.length - 1].at).toBe(LIMIT * 3 - 1)
  })
  it('recorde só vale contra o mesmo jeito de avaliar', () => {
    const l = [T(80), T(140, { judgedBy: 'free' })]
    expect(feat(l, T(85))).toBe('record')
    expect(feat(l, T(80))).toBeNull()
    expect(feat(l, T(60, { judgedBy: 'tap' }))).toBe('first')
    expect(feat(l, T(0))).toBeNull()
    expect(summary(l).best?.v).toBe(140)
    expect(summary(l, 'mic').best?.v).toBe(80)
  })
  it('diz o próximo alvo', () => {
    expect(nextGoal(bpm, [])).toEqual({ v: 60, text: 'Primeira vez: comece a 60 bpm.' })
    expect(nextGoal(bpm, [T(85)])).toEqual({ v: 90, text: 'Limpo a 85 bpm. Tente 90.' })
    expect(nextGoal(bpm, [T(120)]).text).toBe('Limpo a 120 bpm, meta batida. Tente 125.')
    expect(nextGoal(bpm, [T(90), T(60)])).toEqual({ v: 90, text: 'Limpo a 90 bpm, e a última ficou em 60. Volte aos 90.' })
    expect(nextGoal(bpm, [T(0)]).v).toBe(50)
    expect(nextGoal(min, [T(18)])).toEqual({ v: 20, text: 'Seu melhor é 18 por minuto. Tente 20.' })
    expect(nextGoal({ unit: 'pct', start: 60, goal: 95 }, [T(98)]).v).toBe(100)
  })
  it('a escada larga um pouco abaixo do que já sai limpo', () => {
    expect(startingBpm(bpm, [])).toBe(60)
    expect(startingBpm(bpm, [T(95)])).toBe(85)
    expect(startingBpm(bpm, [T(40)])).toBe(40)
    expect(startingBpm(bpm, [T(0)])).toBe(50)
  })
  it('urgência: parado e fraco vem antes de recente e forte', () => {
    const strong = urgency(bpm, [T(118, { at: now })], now)
    const quiet = urgency(bpm, [T(60, { at: now })], now)
    const still = urgency(bpm, [T(118, { at: now - 12 * 864e5 })], now)
    expect(quiet).toBeGreaterThan(strong)
    expect(still).toBeGreaterThan(quiet)
    expect(urgency(bpm, [], now)).toBeGreaterThan(quiet)
  })
})

describe('ladder', () => {
  const run = (from: number, cleanLaps: boolean[], ceiling?: number) => cleanLaps.reduce<Ladder>((e, clear) => climb(e, { clear, judgedBy: 'mic' }, ceiling), newLadder(from))
  it('limpa sobe 5, erro desce 5, e o resultado é a limpa mais rápida', () => {
    const e = run(70, [true, true, false, true])
    expect(e.laps.map((v) => v.bpm)).toEqual([70, 75, 80, 75])
    expect(e.bpm).toBe(80)
    expect(e.over).toBe(false)
    expect(bestLap(e.laps)?.bpm).toBe(75)
  })
  it(`para no erro número ${MAX_MISSES} e não anda mais`, () => {
    const e = run(70, [true, false, true, false, false, true, true])
    expect(e.over).toBe(true)
    expect(e.laps).toHaveLength(5)
  })
  it('não desce do mínimo nem passa do teto', () => {
    expect(run(40, [false]).bpm).toBe(40)
    const e = run(110, [true, true, true], 120)
    expect(e).toMatchObject({ over: true, bpm: 120 })
    expect(bestLap(e.laps)?.bpm).toBe(120)
  })
  it('nada limpo dá resultado nenhum', () => expect(bestLap(run(60, [false, false, false]).laps)).toBeNull())
  it('volta limpa aceita um deslize, não um festival', () => {
    expect(wasClean(28, 32)).toBe(true)
    expect(wasClean(26, 32)).toBe(false)
    expect(wasClean(0, 0)).toBe(false)
  })
  it('trocando o modo no meio, vale o menos rigoroso', () => {
    expect(judgeOf([{ bpm: 60, clear: true, judgedBy: 'mic' }, { bpm: 65, clear: true, judgedBy: 'free' }])).toBe('free')
    expect(judgeOf([{ bpm: 60, clear: true, judgedBy: 'mic' }])).toBe('mic')
  })
})

describe('cards', () => {
  const deck = ['Em', 'G', 'D', 'C']
  const r: Paces = { Em: { s: 1, n: 9 }, G: { s: 1.2, n: 9 }, D: { s: 1.1, n: 9 }, C: { s: 4, n: 9 } }
  it('acorde lento aparece mais e nunca se repete em seguida', () => {
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const seen: string[] = []
    for (let i = 0; i < 600; i++) seen.push(draw(deck, r, seen, rnd))
    const n = (c: string) => seen.filter((x) => x === c).length
    expect(n('C')).toBeGreaterThan(n('Em') * 1.3)
    expect(Math.min(...deck.map(n))).toBeGreaterThan(60)
    expect(seen.some((c, i) => c === seen[i - 1])).toBe(false)
  })
  it('funciona com duas cartas e com uma', () => {
    expect(draw(['A', 'D'], {}, ['A'])).toBe('D')
    expect(draw(['A'], {}, ['A'])).toBe('A')
  })
  it('carta nova conta como lenta', () => expect(weights(['Em', 'F'], r)[1]).toBeGreaterThan(weights(['Em', 'F'], r)[0]))
  it('a média segue o que é recente e ignora pausa longa', () => {
    expect(recordPace({}, 'G', 300).G.s).toBe(12)
    const a = recordPace({ G: { s: 4, n: 3 } }, 'G', 2).G
    expect(a.s).toBeCloseTo(3.2)
    expect(a.n).toBe(4)
  })
  it('lista as mais lentas da rodada', () => {
    expect(slowest([{ key: 'G', s: 1 }, { key: 'C', s: 4 }, { key: 'C', s: 2 }, { key: 'D', s: 2 }], 2)).toEqual([{ key: 'C', s: 3 }, { key: 'D', s: 2 }])
  })
})

describe('catálogo de exercícios', () => {
  it('ids únicos, lições que existem e metas acima da largada', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length)
    for (const e of EXERCISES) {
      expect(e.measure.goal).toBeGreaterThan(e.measure.start)
      if (e.after) expect(lessonById(e.after), e.id).toBeTruthy()
    }
  })
  it('toda escada tem volta curta, em compassos inteiros, com a meta no bpm', () => {
    for (const e of EXERCISES) if (e.type === 'ladder') for (const v of e.variants ?? [undefined]) {
      const c = chartOf(e, v?.id)
      expect(c.beats % c.meter, e.id).toBe(0)
      expect((c.beats * 60) / e.measure.start, e.id).toBeLessThanOrEqual(20)
      expect(c.bpm).toBe(e.measure.goal)
      expect(c.events.length).toBeGreaterThanOrEqual(12)
      if (e.type === 'ladder') expect(e.hear).toBeGreaterThanOrEqual(e.measure.goal)
    }
  })
  it('aranha é uma nota por clique, como a lição ensina, com o metrônomo no lugar da bateria', () => {
    const drill = chartOf(EXERCISES.find((e) => e.id === 'spider') as Parameters<typeof chartOf>[0])
    const step = lessonById('spider')!.steps.find((s) => s.t === 'play')!
    expect(drill.events.map((e) => e.beat)).toEqual(drill.events.map((_, i) => i))
    expect(drill.drums).toBe('none')
    expect(step.t === 'play' && step.chart.events.map((e) => [e.beat, e.notes])).toEqual(drill.events.map((e) => [e.beat, e.notes]))
  })
  it('os cinco desenhos só têm notas da pentatônica de Lá menor', () => {
    const e = EXERCISES.find((x) => x.id === 'pentatonic')!
    for (const v of e.variants!) for (const add of v.chart!.events) expect([9, 0, 2, 4, 7], `${v.name} ${JSON.stringify(add.notes)}`).toContain(noteMidi(add.notes[0]) % 12)
  })
})

describe('setlist', () => {
  const chords = Object.fromEntries(['Em', 'E', 'Am', 'G', 'D', 'C'].map((c) => [c, { level: 3, last: now }]))
  const lessons = Object.fromEntries(['fretboard-map', 'downstrokes', 'gallop', 'show-garage'].map((k) => [k, { status: 'done' as const, picks: 2, at: 1 }]))
  const s: Save = { ...EMPTY, started: true, chords, lessons }
  const ids = (x: Save) => setlist(x, 0, now).map((i) => i.id)
  it('quem está começando recebe só o que já dá para fazer', () => {
    const l = ids({ ...EMPTY, started: true })
    expect(l[0]).toBe('tune')
    expect(l).toContain('spider')
    expect(l).not.toContain('gallop')
    expect(l).not.toContain('cards')
  })
  it('escolhe o mais fraco ou mais parado', () => {
    const strong = (id: string, days: number) => [T(EXERCISES.find((e) => e.id === id)!.measure.goal, { at: now - days * 864e5 })]
    const drills = { spider: strong('spider', 0), alternate: strong('alternate', 0), gallop: strong('gallop', 13), gate: strong('open-gate', 0), notes: strong('notes', 0) }
    expect(ids({ ...s, drills })).toContain('gallop')
    const t2 = { ...drills, gallop: strong('gallop', 0), alternate: [T(50, { at: now })] }
    expect(ids({ ...s, drills: t2 })).toContain('alternate')
  })
  it('não repete exercício e toda rota aponta para algo que existe', () => {
    const l = setlist(s, 0, now)
    expect(new Set(l.map((i) => i.id)).size).toBe(l.length)
    for (const i of l) if (i.route[0] === 'practice' && i.route[1] !== 'tuner') expect(EXERCISES.some((e) => e.id === i.route[1]), i.route.join('/')).toBe(true)
  })
})

describe('dados salvos', () => {
  it('backup antigo, sem os campos novos, continua entrando', () => {
    const { drills: _t, paces: _r, ...old } = EMPTY
    const s = readBackup(JSON.stringify({ ...old, fans: 7, changes: { 'E / Em': 34 } }))
    expect(s).toMatchObject({ fans: 7, drills: {}, paces: {}, changes: { 'E / Em': 34 } })
  })
  it('backup novo vai e volta, e tentativa estragada fica de fora', () => {
    const t = T(85, { at: 5, hits: [28, 32] })
    expect(readBackup(JSON.stringify({ ...EMPTY, drills: { spider: [t] } })).drills).toEqual({ spider: [t] })
    expect(cleanDrills({ spider: [t, null, { v: 'x' }], gallop: 5, punk: [{ at: 1, v: 2, judgedBy: 'chute' }] })).toEqual({ spider: [t] })
    expect(() => readBackup(JSON.stringify({ ...EMPTY, drills: [] }))).toThrow()
  })
  it('o histórico cheio cabe folgado no navegador', () => {
    const filled = Array.from({ length: LIMIT }, () => T(120, { at: now, hits: [28, 32], detail: { chords: 6 } }))
    const keys = [...EXERCISES.flatMap((e) => (e.variants ?? [undefined]).map((v) => drillKey(e.id, v?.id))), ...Array.from({ length: 30 }, (_, i) => `changes:${i}`)]
    expect(JSON.stringify(Object.fromEntries(keys.map((c) => [c, filled]))).length).toBeLessThan(250_000)
  })
})
