import { describe, expect, it } from 'vitest'
import { TROPHIES } from '../src/data/rewards'
import { exercicio, jaSabe, licao, musica, naoSabe, tempo, teoria, troca } from '../src/regras/ganhos'
import { aprende, rust, tocou } from '../src/regras/memoria'
import { merecidos, premiar } from '../src/regras/premios'
import { EMPTY } from '../src/state/progress'
import type { Save } from '../src/tipos/salvo'

/** Uma data longe de hoje, para quebrar se alguma regra olhar o relógio em vez da hora que recebeu. */
const AGORA = new Date(2031, 4, 10, 20).getTime()
const DIA = 864e5
const congela = <T,>(x: T): T => {
  if (x && typeof x === 'object') Object.values(Object.freeze(x)).forEach(congela)
  return x
}
/** Congelado: regra que mexer no que recebeu estoura aqui. */
const com = (p: Partial<Save>): Save => congela(structuredClone({ ...EMPTY, ...p }))

describe('memória dos acordes', () => {
  it('quanto mais firme o acorde, mais tempo ele aguenta parado', () => {
    const parado = (dias: number) => [0, 1, 2, 3, 4, 5, 9].map((nivel) => rust({ nivel, ultimo: AGORA - dias * DIA }, AGORA) >= 1)
    expect(parado(1)).toEqual([true, false, false, false, false, false, false])
    expect(parado(7)).toEqual([true, true, true, true, false, false, false])
    expect(parado(30)).toEqual([true, true, true, true, true, true, true])
  })
  it('tocar limpo sobe uma vez por dia, errar desce sempre', () => {
    const ontem = { nivel: 2, ultimo: AGORA - DIA }
    const subiu = tocou(ontem, true, AGORA)
    expect(subiu).toEqual({ nivel: 3, ultimo: AGORA })
    expect(tocou(subiu, true, AGORA + 60_000)).toEqual({ nivel: 3, ultimo: AGORA + 60_000 })
    expect(tocou(subiu, false, AGORA + 60_000)).toEqual({ nivel: 2, ultimo: AGORA + 60_000 })
  })
  it('aprender não mexe em quem já estava', () => {
    const { chords } = com({ chords: { Em: { nivel: 4, ultimo: 1 } } })
    expect(aprende(chords, ['Em', 'G'], 1, AGORA)).toEqual({ Em: { nivel: 4, ultimo: 1 }, G: { nivel: 1, ultimo: AGORA } })
  })
})

describe('quanto rende', () => {
  const l = { id: 'x', ensina: ['Em'] }
  it('lição: primeira vez, repetição e show', () => {
    const novo = com({})
    const a = licao(novo, l, 1, AGORA)
    expect(a).toEqual({ muda: { lessons: { x: { status: 'feita', palhetas: 3, em: AGORA } }, chords: { Em: { nivel: 1, ultimo: AGORA } } }, rende: { fas: 120, palhetas: 3, primeira: true } })
    const b = licao(com(a.muda), l, 0, AGORA + 1)
    expect(b.rende).toEqual({ fas: 20, palhetas: 1, primeira: false })
    expect(b.muda.lessons!.x).toEqual({ status: 'feita', palhetas: 3, em: AGORA + 1 })
    expect(licao(novo, { ...l, show: true }, 1, AGORA).rende.fas).toBe(240)
  })
  it('música', () => expect([0, 0.6, 1].map((n) => musica(n).fas)).toEqual([30, 40, 50]))
  it('teoria: aula nova, repetida e laboratório', () => {
    const a = teoria(com({}), 'x', 1, AGORA)
    expect(a).toEqual({ muda: { teoria: { x: { palhetas: 3, em: AGORA } } }, rende: { fas: 110, palhetas: 3, primeira: true } })
    expect(teoria(com(a.muda), 'x', 1, AGORA).rende).toEqual({ fas: 25, palhetas: 3, primeira: false })
    expect(teoria(com({}), null, 1, AGORA)).toEqual({ muda: {}, rende: { fas: 25, palhetas: 3, primeira: false } })
  })
  it('troca: só o recorde muda o que está guardado', () => {
    const s = com({ trocas: { 'A / D': 20 } })
    expect(troca(s, 'A / D', 20)).toEqual({ muda: {}, recorde: false, fas: 10 })
    expect(troca(s, 'A / D', 21)).toEqual({ muda: { trocas: { 'A / D': 21 } }, recorde: true, fas: 21 })
  })
  it('exercício: guarda a tentativa e paga mais por recorde', () => {
    const t = { em: AGORA, v: 80, juiz: 'mic' as const }
    const a = exercicio(com({}), 'aranha', t)
    expect(a).toEqual({ muda: { treinos: { aranha: [t] } }, feito: 'primeira', fas: 15 })
    expect(exercicio(com(a.muda), 'aranha', { ...t, v: 81 })).toMatchObject({ feito: 'recorde', fas: 20 })
  })
  it('tempo: a meta sai uma vez no dia, e o minuto que fecha o dia manda conferir', () => {
    const s = com({ meta: 2 })
    expect(tempo(s, 59, AGORA)).toEqual({ muda: { dias: { '2031-05-10': 59 } }, meta: false, confere: false })
    expect(tempo(s, 60, AGORA)).toMatchObject({ meta: false, confere: true })
    const bateu = tempo(s, 120, AGORA)
    expect(bateu).toEqual({ muda: { dias: { '2031-05-10': 120 }, metas: { '2031-05-10': true } }, meta: true, confere: true })
    expect(tempo(com({ meta: 2, ...bateu.muda }), 60, AGORA)).toMatchObject({ meta: false, confere: false })
    expect(tempo(com({ meta: 2, ...bateu.muda }), 120, AGORA + DIA).meta).toBe(true)
  })
  it('dizer que não sabe desfaz o que dizer que sabe fez', () => {
    const s = com({})
    const sabe = jaSabe(s, ['conheca', 'afinar'], AGORA)
    expect(Object.keys(sabe.lessons)).toEqual(['conheca', 'afinar'])
    expect(naoSabe(congela(naoSabe(congela(sabe), 'afinar')), 'conheca')).toEqual({ lessons: {}, chords: {} })
  })
})

describe('prêmios', () => {
  it('todo troféu tem a sua condição, e só ele', () => expect(Object.keys(merecidos(EMPTY, AGORA)).sort()).toEqual(TROPHIES.map((t) => t.id).sort()))
  it('a sequência de dias conta a partir da hora recebida', () => {
    const s = com({ dias: { '2031-05-08': 60, '2031-05-09': 60, '2031-05-10': 60 } })
    expect(merecidos(s, AGORA).fogo3).toBe(true)
    expect(merecidos(s, AGORA + 2 * DIA).fogo3).toBe(false)
  })
  it('soma os fãs e devolve só o que é novo, na ordem em que a tela mostra', () => {
    const s = com({ fas: 390, trofeus: { cinco: 1 }, chords: Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((c) => [c, { nivel: 1, ultimo: 1 }])), trocas: { x: 30 } })
    const { muda, premios } = premiar(s, 110, AGORA)
    expect(muda).toEqual({ fas: 500, trofeus: { cinco: 1, troca30: AGORA } })
    expect(premios.map((p) => p.tipo)).toEqual(['nivel', 'guitarra', 'trofeu'])
    expect(premiar(com({ ...s, ...muda }), 0, AGORA + 1)).toEqual({ muda, premios: [] })
  })
})
