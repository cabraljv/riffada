import { describe, expect, it } from 'vitest'
import { chartDe, chaveDe, EXERCICIOS } from '../src/data/exercicios'
import { lessonById } from '../src/data/curriculum'
import { anota, lentas, pesos, sorteia } from '../src/music/cartas'
import { noteMidi } from '../src/music/chart'
import { ERROS, foiLimpa, juizDe, melhorVolta, novaEscada, sobe, type Escada } from '../src/music/escada'
import { alvo, feito, guarda, largada, LIMITE, limpaTreinos, resumo, urgencia, type Medida } from '../src/music/evolucao'
import { setlist } from '../src/regras/setlist'
import { EMPTY, readBackup } from '../src/state/progress'
import type { Ritmos, Save, Tentativa } from '../src/tipos/salvo'

const bpm: Medida = { unidade: 'bpm', inicio: 60, meta: 120 }
const min: Medida = { unidade: 'min', inicio: 10, meta: 30 }
const T = (v: number, x: Partial<Tentativa> = {}): Tentativa => ({ em: 0, v, juiz: 'mic', ...x })
const now = new Date(2026, 11, 23, 20).getTime()

describe('histórico', () => {
  it('respeita o limite, mas nunca joga fora um recorde', () => {
    let l: Tentativa[] = []
    for (let i = 0; i < LIMITE * 3; i++) l = guarda(l, T(i === 2 ? 150 : 60 + (i % 5), { em: i, juiz: i === 3 ? 'livre' : 'mic' }))
    expect(l).toHaveLength(LIMITE)
    expect(resumo(l, 'mic').melhor?.v).toBe(150)
    expect(resumo(l, 'livre').total).toBe(1)
    expect(l[l.length - 1].em).toBe(LIMITE * 3 - 1)
  })
  it('recorde só vale contra o mesmo jeito de avaliar', () => {
    const l = [T(80), T(140, { juiz: 'livre' })]
    expect(feito(l, T(85))).toBe('recorde')
    expect(feito(l, T(80))).toBeNull()
    expect(feito(l, T(60, { juiz: 'toque' }))).toBe('primeira')
    expect(feito(l, T(0))).toBeNull()
    expect(resumo(l).melhor?.v).toBe(140)
    expect(resumo(l, 'mic').melhor?.v).toBe(80)
  })
  it('diz o próximo alvo', () => {
    expect(alvo(bpm, [])).toEqual({ v: 60, texto: 'Primeira vez: comece a 60 bpm.' })
    expect(alvo(bpm, [T(85)])).toEqual({ v: 90, texto: 'Limpo a 85 bpm. Tente 90.' })
    expect(alvo(bpm, [T(120)]).texto).toBe('Limpo a 120 bpm, meta batida. Tente 125.')
    expect(alvo(bpm, [T(90), T(60)])).toEqual({ v: 90, texto: 'Limpo a 90 bpm, e a última ficou em 60. Volte aos 90.' })
    expect(alvo(bpm, [T(0)]).v).toBe(50)
    expect(alvo(min, [T(18)])).toEqual({ v: 20, texto: 'Seu melhor é 18 por minuto. Tente 20.' })
    expect(alvo({ unidade: 'pct', inicio: 60, meta: 95 }, [T(98)]).v).toBe(100)
  })
  it('a escada larga um pouco abaixo do que já sai limpo', () => {
    expect(largada(bpm, [])).toBe(60)
    expect(largada(bpm, [T(95)])).toBe(85)
    expect(largada(bpm, [T(40)])).toBe(40)
    expect(largada(bpm, [T(0)])).toBe(50)
  })
  it('urgência: parado e fraco vem antes de recente e forte', () => {
    const forte = urgencia(bpm, [T(118, { em: now })], now)
    const fraco = urgencia(bpm, [T(60, { em: now })], now)
    const parado = urgencia(bpm, [T(118, { em: now - 12 * 864e5 })], now)
    expect(fraco).toBeGreaterThan(forte)
    expect(parado).toBeGreaterThan(fraco)
    expect(urgencia(bpm, [], now)).toBeGreaterThan(fraco)
  })
})

describe('escada', () => {
  const run = (from: number, limpas: boolean[], teto?: number) => limpas.reduce<Escada>((e, limpa) => sobe(e, { limpa, juiz: 'mic' }, teto), novaEscada(from))
  it('limpa sobe 5, erro desce 5, e o resultado é a limpa mais rápida', () => {
    const e = run(70, [true, true, false, true])
    expect(e.voltas.map((v) => v.bpm)).toEqual([70, 75, 80, 75])
    expect(e.bpm).toBe(80)
    expect(e.fim).toBe(false)
    expect(melhorVolta(e.voltas)?.bpm).toBe(75)
  })
  it(`para no erro número ${ERROS} e não anda mais`, () => {
    const e = run(70, [true, false, true, false, false, true, true])
    expect(e.fim).toBe(true)
    expect(e.voltas).toHaveLength(5)
  })
  it('não desce do mínimo nem passa do teto', () => {
    expect(run(40, [false]).bpm).toBe(40)
    const e = run(110, [true, true, true], 120)
    expect(e).toMatchObject({ fim: true, bpm: 120 })
    expect(melhorVolta(e.voltas)?.bpm).toBe(120)
  })
  it('nada limpo dá resultado nenhum', () => expect(melhorVolta(run(60, [false, false, false]).voltas)).toBeNull())
  it('volta limpa aceita um deslize, não um festival', () => {
    expect(foiLimpa(28, 32)).toBe(true)
    expect(foiLimpa(26, 32)).toBe(false)
    expect(foiLimpa(0, 0)).toBe(false)
  })
  it('trocando o modo no meio, vale o menos rigoroso', () => {
    expect(juizDe([{ bpm: 60, limpa: true, juiz: 'mic' }, { bpm: 65, limpa: true, juiz: 'livre' }])).toBe('livre')
    expect(juizDe([{ bpm: 60, limpa: true, juiz: 'mic' }])).toBe('mic')
  })
})

describe('cartas', () => {
  const baralho = ['Em', 'G', 'D', 'C']
  const r: Ritmos = { Em: { s: 1, n: 9 }, G: { s: 1.2, n: 9 }, D: { s: 1.1, n: 9 }, C: { s: 4, n: 9 } }
  it('acorde lento aparece mais e nunca se repete em seguida', () => {
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const seen: string[] = []
    for (let i = 0; i < 600; i++) seen.push(sorteia(baralho, r, seen, rnd))
    const n = (c: string) => seen.filter((x) => x === c).length
    expect(n('C')).toBeGreaterThan(n('Em') * 1.3)
    expect(Math.min(...baralho.map(n))).toBeGreaterThan(60)
    expect(seen.some((c, i) => c === seen[i - 1])).toBe(false)
  })
  it('funciona com duas cartas e com uma', () => {
    expect(sorteia(['A', 'D'], {}, ['A'])).toBe('D')
    expect(sorteia(['A'], {}, ['A'])).toBe('A')
  })
  it('carta nova conta como lenta', () => expect(pesos(['Em', 'F'], r)[1]).toBeGreaterThan(pesos(['Em', 'F'], r)[0]))
  it('a média segue o que é recente e ignora pausa longa', () => {
    expect(anota({}, 'G', 300).G.s).toBe(12)
    const a = anota({ G: { s: 4, n: 3 } }, 'G', 2).G
    expect(a.s).toBeCloseTo(3.2)
    expect(a.n).toBe(4)
  })
  it('lista as mais lentas da rodada', () => {
    expect(lentas([{ chave: 'G', s: 1 }, { chave: 'C', s: 4 }, { chave: 'C', s: 2 }, { chave: 'D', s: 2 }], 2)).toEqual([{ chave: 'C', s: 3 }, { chave: 'D', s: 2 }])
  })
})

describe('catálogo de exercícios', () => {
  it('ids únicos, lições que existem e metas acima da largada', () => {
    expect(new Set(EXERCICIOS.map((e) => e.id)).size).toBe(EXERCICIOS.length)
    for (const e of EXERCICIOS) {
      expect(e.medida.meta).toBeGreaterThan(e.medida.inicio)
      if (e.depois) expect(lessonById(e.depois), e.id).toBeTruthy()
    }
  })
  it('toda escada tem volta curta, em compassos inteiros, com a meta no bpm', () => {
    for (const e of EXERCICIOS) if (e.tipo === 'escada') for (const v of e.variantes ?? [undefined]) {
      const c = chartDe(e, v?.id)
      expect(c.beats % c.meter, e.id).toBe(0)
      expect((c.beats * 60) / e.medida.inicio, e.id).toBeLessThanOrEqual(20)
      expect(c.bpm).toBe(e.medida.meta)
      expect(c.events.length).toBeGreaterThanOrEqual(12)
      if (e.tipo === 'escada') expect(e.ouve).toBeGreaterThanOrEqual(e.medida.meta)
    }
  })
  it('aranha é uma nota por clique, como a lição ensina, com o metrônomo no lugar da bateria', () => {
    const treino = chartDe(EXERCICIOS.find((e) => e.id === 'aranha') as Parameters<typeof chartDe>[0])
    const passo = lessonById('aranha')!.steps.find((s) => s.t === 'tocar')!
    expect(treino.events.map((e) => e.beat)).toEqual(treino.events.map((_, i) => i))
    expect(treino.drums).toBe('nenhuma')
    expect(passo.t === 'tocar' && passo.chart.events.map((e) => [e.beat, e.notes])).toEqual(treino.events.map((e) => [e.beat, e.notes]))
  })
  it('os cinco desenhos só têm notas da pentatônica de Lá menor', () => {
    const e = EXERCICIOS.find((x) => x.id === 'pentatonica')!
    for (const v of e.variantes!) for (const ev of v.chart!.events) expect([9, 0, 2, 4, 7], `${v.nome} ${JSON.stringify(ev.notes)}`).toContain(noteMidi(ev.notes[0]) % 12)
  })
})

describe('setlist', () => {
  const chords = Object.fromEntries(['Em', 'E', 'Am', 'G', 'D', 'C'].map((c) => [c, { nivel: 3, ultimo: now }]))
  const lessons = Object.fromEntries(['mapa', 'batida-baixo', 'galope', 'show-garagem'].map((k) => [k, { status: 'feita' as const, palhetas: 2, em: 1 }]))
  const s: Save = { ...EMPTY, comecou: true, chords, lessons }
  const ids = (x: Save) => setlist(x, 0, now).map((i) => i.id)
  it('quem está começando recebe só o que já dá para fazer', () => {
    const l = ids({ ...EMPTY, comecou: true })
    expect(l[0]).toBe('afinar')
    expect(l).toContain('aranha')
    expect(l).not.toContain('galope')
    expect(l).not.toContain('cartas')
  })
  it('escolhe o mais fraco ou mais parado', () => {
    const forte = (id: string, dias: number) => [T(EXERCICIOS.find((e) => e.id === id)!.medida.meta, { em: now - dias * 864e5 })]
    const treinos = { aranha: forte('aranha', 0), alternada: forte('alternada', 0), galope: forte('galope', 13), portao: forte('portao', 0), notas: forte('notas', 0) }
    expect(ids({ ...s, treinos })).toContain('galope')
    const t2 = { ...treinos, galope: forte('galope', 0), alternada: [T(50, { em: now })] }
    expect(ids({ ...s, treinos: t2 })).toContain('alternada')
  })
  it('não repete exercício e toda rota aponta para algo que existe', () => {
    const l = setlist(s, 0, now)
    expect(new Set(l.map((i) => i.id)).size).toBe(l.length)
    for (const i of l) if (i.rota[0] === 'treino' && i.rota[1] !== 'afinador') expect(EXERCICIOS.some((e) => e.id === i.rota[1]), i.rota.join('/')).toBe(true)
  })
})

describe('dados salvos', () => {
  it('backup antigo, sem os campos novos, continua entrando', () => {
    const { treinos: _t, ritmos: _r, ...old } = EMPTY
    const s = readBackup(JSON.stringify({ ...old, fas: 7, trocas: { 'E / Em': 34 } }))
    expect(s).toMatchObject({ fas: 7, treinos: {}, ritmos: {}, trocas: { 'E / Em': 34 } })
  })
  it('backup novo vai e volta, e tentativa estragada fica de fora', () => {
    const t = T(85, { em: 5, de: [28, 32] })
    expect(readBackup(JSON.stringify({ ...EMPTY, treinos: { aranha: [t] } })).treinos).toEqual({ aranha: [t] })
    expect(limpaTreinos({ aranha: [t, null, { v: 'x' }], galope: 5, punk: [{ em: 1, v: 2, juiz: 'chute' }] })).toEqual({ aranha: [t] })
    expect(() => readBackup(JSON.stringify({ ...EMPTY, treinos: [] }))).toThrow()
  })
  it('o histórico cheio cabe folgado no navegador', () => {
    const cheio = Array.from({ length: LIMITE }, () => T(120, { em: now, de: [28, 32], obs: '6 acordes' }))
    const chaves = [...EXERCICIOS.flatMap((e) => (e.variantes ?? [undefined]).map((v) => chaveDe(e.id, v?.id))), ...Array.from({ length: 30 }, (_, i) => `trocas:${i}`)]
    expect(JSON.stringify(Object.fromEntries(chaves.map((c) => [c, cheio]))).length).toBeLessThan(250_000)
  })
})
