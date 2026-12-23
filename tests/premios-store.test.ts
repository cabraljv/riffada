import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LESSONS } from '../src/data/curriculum'
import { GUITARS, RANKS, TROPHIES } from '../src/data/rewards'
import { THEORY } from '../src/data/teoria'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'

/**
 * O que cada ação do store paga e grava, visto de fora. Foi escrito antes de as regras saírem do store, para provar
 * que nada mudou. Os números são de propósito literais: mudar um deles muda o jogo de quem já usa.
 */
const AGORA = new Date(2026, 11, 23, 20).getTime()
const DIA = 864e5
const HOJE = '2026-12-23'
const s = () => useStore.getState()
const poe = (p: Partial<typeof EMPTY>) => s().restore({ ...EMPTY, comecou: true, ...p })
const avisos = () => s().avisos.map((a) => (a.tipo === 'trofeu' ? `trofeu:${a.trofeu.id}` : a.tipo === 'meta' ? `meta:${a.fas}` : `${a.tipo}:${a.nome}`))
const feita = { status: 'feita' as const, palhetas: 2, em: 1 }
const acordes = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`x${i}`, { nivel: 1, ultimo: 1 }]))
const seguidos = (n: number, segundos = 60) => Object.fromEntries(Array.from({ length: n }, (_, i) => {
  const d = new Date(2026, 11, 23 - i, 12)
  return [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, segundos]
}))
/** Uma ação que paga zero fãs e só confere os prêmios. */
const confere = () => s().begin([])

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: AGORA })
  poe({})
})
afterEach(() => vi.useRealTimers())

describe('lição', () => {
  it('a primeira vez paga por palheta, e repetir paga um quarto', () => {
    expect(s().finishLesson('afinar', 0.9)).toEqual({ fas: 120, palhetas: 3, primeira: true })
    expect(s().finishLesson('afinar', 0.9)).toEqual({ fas: 30, palhetas: 3, primeira: false })
    expect(s().finishLesson('mapa', 0.6)).toEqual({ fas: 100, palhetas: 2, primeira: true })
    expect(s().finishLesson('conheca', 0)).toEqual({ fas: 80, palhetas: 1, primeira: true })
    expect(s().fas).toBe(330)
  })
  it('as palhetas viram em 0,55 e 0,85', () => {
    expect([0.549, 0.55, 0.849, 0.85].map((n) => s().finishSong(n).palhetas)).toEqual([1, 2, 2, 3])
  })
  it('show paga em dobro', () => {
    const show = LESSONS.find((l) => l.show)!
    expect(s().finishLesson(show.id, 1).fas).toBe(240)
    expect(s().finishLesson(show.id, 0).fas).toBe(40)
  })
  it('guarda a melhor palheta e a hora da última vez', () => {
    s().finishLesson('afinar', 1)
    vi.setSystemTime(AGORA + 5)
    s().finishLesson('afinar', 0)
    expect(s().lessons.afinar).toEqual({ status: 'feita', palhetas: 3, em: AGORA + 5 })
  })
  it('a que a pessoa disse que sabia ainda paga como primeira', () => {
    s().toggleKnown('afinar')
    expect(s().finishLesson('afinar', 1)).toEqual({ fas: 120, palhetas: 3, primeira: true })
  })
  it('ensina os acordes sem mexer nos que já existem', () => {
    const l = LESSONS.find((x) => (x.ensina?.length ?? 0) >= 1)!
    const velho = { nivel: 4, ultimo: 7 }
    poe({ chords: { [l.ensina![0]]: velho } })
    s().finishLesson(l.id, 1)
    expect(s().chords[l.ensina![0]]).toEqual(velho)
    poe({})
    s().finishLesson(l.id, 1)
    expect(s().chords).toEqual(Object.fromEntries(l.ensina!.map((c) => [c, { nivel: 1, ultimo: AGORA }])))
  })
})

describe('já sei', () => {
  const l = LESSONS.find((x) => (x.ensina?.length ?? 0) >= 1)!
  it('marca, ensina no nível 2, e desmarcar esquece os acordes sem conferir prêmio', () => {
    s().toggleKnown(l.id)
    expect(s().lessons[l.id]).toEqual({ status: 'sabia', palhetas: 0, em: AGORA })
    expect(s().chords[l.ensina![0]]).toEqual({ nivel: 2, ultimo: AGORA })
    useStore.setState({ dias: seguidos(3) })
    s().toggleKnown(l.id)
    expect(s().lessons).toEqual({})
    expect(s().chords).toEqual({})
    expect(avisos()).toEqual([])
    s().toggleKnown(l.id)
    expect(avisos()).toEqual(['trofeu:fogo3'])
    expect(s().fas).toBe(0)
  })
  it('na chegada marca várias, sem trocar a que já estava', () => {
    poe({ comecou: false, lessons: { [l.id]: feita } })
    s().begin([l.id, 'afinar', 'nao-existe'])
    expect(s().comecou).toBe(true)
    expect(s().lessons).toEqual({ [l.id]: feita, afinar: { status: 'sabia', palhetas: 0, em: AGORA }, 'nao-existe': { status: 'sabia', palhetas: 0, em: AGORA } })
    expect(s().chords[l.ensina![0]]).toEqual({ nivel: 2, ultimo: AGORA })
    expect(avisos()).toEqual(['trofeu:primeiro'])
  })
})

describe('memória dos acordes', () => {
  const toca = (nivel: number, ultimo: number, limpo: boolean) => {
    poe({ chords: { Em: { nivel, ultimo } } })
    s().practiced('Em', limpo)
    return s().chords.Em
  }
  it('sobe um nível por dia, até 5', () => {
    expect(toca(2, AGORA - DIA, true)).toEqual({ nivel: 3, ultimo: AGORA })
    expect(toca(2, AGORA - 60_000, true)).toEqual({ nivel: 2, ultimo: AGORA })
    expect(toca(5, AGORA - DIA, true).nivel).toBe(5)
  })
  it('o dia vira à meia-noite da pessoa, não 24 horas depois', () => {
    vi.setSystemTime(new Date(2026, 11, 23, 0, 5))
    expect(toca(2, new Date(2026, 11, 22, 23, 55).getTime(), true).nivel).toBe(3)
  })
  it('erro desce sempre, até 0', () => {
    expect(toca(2, AGORA - 60_000, false)).toEqual({ nivel: 1, ultimo: AGORA })
    expect(toca(0, AGORA - DIA, false).nivel).toBe(0)
  })
  it('acorde que a pessoa não aprendeu não entra, e nada paga fãs', () => {
    s().practiced('F', true)
    expect(s().chords).toEqual({})
    expect(s().fas).toBe(0)
  })
})

describe('trocas, músicas, teoria e exercícios', () => {
  it('troca paga metade até 30, mais 10 no recorde', () => {
    expect(s().recordChange('A / D', 25)).toEqual({ recorde: true, fas: 23 })
    expect(s().recordChange('A / D', 25)).toEqual({ recorde: false, fas: 13 })
    expect(s().recordChange('A / D', 90)).toEqual({ recorde: true, fas: 40 })
    expect(s().recordChange('A / D', 10)).toEqual({ recorde: false, fas: 5 })
    expect(s().recordChange('E / A', 0)).toEqual({ recorde: false, fas: 0 })
    expect(s().trocas).toEqual({ 'A / D': 90 })
    expect(s().fas).toBe(81)
  })
  it('música paga sempre igual', () => {
    expect([0, 0.6, 1, 1].map((n) => s().finishSong(n))).toEqual([
      { fas: 30, palhetas: 1, primeira: true }, { fas: 40, palhetas: 2, primeira: true },
      { fas: 50, palhetas: 3, primeira: true }, { fas: 50, palhetas: 3, primeira: true },
    ])
    expect(s().fas).toBe(170)
  })
  it('teoria paga mais na primeira vez, e o laboratório não guarda nada', () => {
    const { id } = THEORY[0]
    expect(s().finishTheory(id, 1)).toEqual({ fas: 110, palhetas: 3, primeira: true })
    vi.setSystemTime(AGORA + 5)
    expect(s().finishTheory(id, 0)).toEqual({ fas: 15, palhetas: 1, primeira: false })
    expect(s().teoria).toEqual({ [id]: { palhetas: 3, em: AGORA + 5 } })
    expect(s().finishTheory(null, 0.6)).toEqual({ fas: 20, palhetas: 2, primeira: false })
    expect(Object.keys(s().teoria)).toEqual([id])
    expect(s().fas).toBe(145)
  })
  it('exercício paga 10, 15 na estreia e 20 no recorde', () => {
    const t = (v: number, premio?: boolean) => s().logAttempt('aranha', { v, juiz: 'mic' }, premio)
    expect(t(70)).toEqual({ feito: 'primeira', fas: 15 })
    expect(t(60)).toEqual({ feito: null, fas: 10 })
    expect(t(80)).toEqual({ feito: 'recorde', fas: 20 })
    expect(t(90, false)).toEqual({ feito: 'recorde', fas: 0 })
    expect(s().fas).toBe(45)
    expect(s().treinos.aranha.at(-1)).toEqual({ v: 90, juiz: 'mic', em: AGORA })
  })
  it('sem prêmio, a tentativa não confere troféu', () => {
    useStore.setState({ dias: seguidos(3) })
    s().logAttempt('aranha', { v: 70, juiz: 'mic' }, false)
    expect(avisos()).toEqual([])
    s().logAttempt('aranha', { v: 70, juiz: 'mic' })
    expect(avisos()).toEqual(['trofeu:fogo3'])
  })
})

describe('tempo de treino', () => {
  it('bater a meta paga 50 uma vez por dia', () => {
    poe({ meta: 15 })
    s().addSeconds(899)
    expect(s().fas).toBe(0)
    s().addSeconds(1)
    expect(s().metas).toEqual({ [HOJE]: true })
    expect(avisos()).toEqual(['meta:50'])
    s().addSeconds(900)
    expect(s().fas).toBe(50)
    expect(s().dias).toEqual({ [HOJE]: 1800 })
  })
  it('o aviso da meta vem antes do que ela liberou', () => {
    poe({ meta: 1, fas: 140, dias: seguidos(3) })
    s().addSeconds(5)
    expect(avisos()).toEqual(['meta:50', 'nivel:Banda de garagem', 'trofeu:fogo3'])
  })
  it('só confere a sequência ao passar de um minuto', () => {
    const { [HOJE]: _hoje, ...antes } = seguidos(3)
    poe({ dias: antes })
    s().addSeconds(59)
    expect(avisos()).toEqual([])
    s().addSeconds(1)
    expect(avisos()).toEqual(['trofeu:fogo3'])
    poe({ dias: { ...seguidos(3), [HOJE]: 60 } })
    s().addSeconds(5)
    expect(avisos()).toEqual([])
  })
})

describe('níveis e guitarras', () => {
  it('avisa cada nível ao chegar nele, na conta exata', () => {
    for (const r of RANKS.slice(1)) {
      poe({ fas: r.fas - 31 })
      s().finishSong(0)
      expect(avisos().filter((a) => a.startsWith('nivel')), r.nome).toEqual([])
      poe({ fas: r.fas - 30 })
      s().finishSong(0)
      expect(avisos(), r.nome).toContain(`nivel:${r.nome}`)
    }
  })
  it('avisa cada guitarra ao liberar, e só uma vez', () => {
    for (const g of GUITARS.filter((x) => x.fas)) {
      poe({ fas: g.fas - 30 })
      s().finishSong(0)
      expect(avisos(), g.nome).toContain(`guitarra:${g.nome}`)
      s().finishSong(0)
      expect(avisos().filter((a) => a === `guitarra:${g.nome}`)).toHaveLength(1)
    }
  })
  it('pulando vários níveis avisa só o último, mas todas as guitarras; nível, guitarra e troféu nesta ordem', () => {
    poe({ fas: 390, meta: 1, dias: { [HOJE]: 30 }, lessons: { afinar: feita } })
    useStore.setState({ fas: 1190 })
    s().finishSong(1)
    expect(avisos()).toEqual(['nivel:Banda de abertura', 'guitarra:Trovoada', 'trofeu:primeiro'])
  })
  it('os avisos se somam, com número próprio, e saem um a um', () => {
    poe({ fas: 390, lessons: { afinar: feita } })
    s().finishSong(1)
    const [a, b, ...resto] = s().avisos
    expect(resto).toEqual([])
    expect(b.id).toBeGreaterThan(a.id)
    s().dismiss(a.id)
    expect(s().avisos).toEqual([b])
  })
})

describe('troféus', () => {
  const musica = { id: 'm', titulo: '', artista: '', texto: '', bpm: 90, batida: 'baixo4', tempos: 4, em: 1 }
  const licoes = Object.fromEntries(LESSONS.map((l) => [l.id, { status: 'sabia' as const, palhetas: 0, em: 1 }]))
  const teoria = (n: number) => Object.fromEntries(THEORY.slice(0, n).map((l) => [l.id, { palhetas: 1, em: 1 }]))
  const { [LESSONS[0].id]: _uma, ...quaseTodas } = licoes
  /** Para cada troféu: o que falta por pouco e o que basta. */
  const CASOS: Record<string, [Partial<typeof EMPTY>, Partial<typeof EMPTY>]> = {
    primeiro: [{ lessons: { afinar: { ...feita, status: 'sabia' } } }, { lessons: { afinar: feita } }],
    fogo3: [{ dias: seguidos(2) }, { dias: seguidos(3) }],
    fogo7: [{ dias: seguidos(6) }, { dias: seguidos(7) }],
    fogo30: [{ dias: seguidos(29) }, { dias: seguidos(30) }],
    cinco: [{ chords: acordes(4) }, { chords: acordes(5) }],
    dez: [{ chords: acordes(9) }, { chords: acordes(10) }],
    troca30: [{ trocas: { a: 29, b: 1 } }, { trocas: { a: 30, b: 1 } }],
    troca60: [{ trocas: { a: 59 } }, { trocas: { a: 60 } }],
    perfeito: [{ lessons: { afinar: feita } }, { lessons: { afinar: { ...feita, palhetas: 3 } } }],
    teoria5: [{ teoria: teoria(4) }, { teoria: teoria(5) }],
    teoria: [{ teoria: teoria(THEORY.length - 1) }, { teoria: teoria(THEORY.length) }],
    importou: [{}, { musicas: [musica] }],
    hora: [{ dias: { '2020-01-01': 35_999 } }, { dias: { '2020-01-01': 20_000, '2020-02-01': 16_000 } }],
    colete: [{ lessons: quaseTodas }, { lessons: licoes }],
  }
  it('todo troféu tem um caso aqui', () => expect(Object.keys(CASOS).sort()).toEqual(TROPHIES.map((t) => t.id).sort()))
  it.each(Object.entries(CASOS))('%s', (id, [falta, basta]) => {
    poe(falta)
    confere()
    expect(avisos()).not.toContain(`trofeu:${id}`)
    expect(s().trofeus[id]).toBeUndefined()
    poe(basta)
    confere()
    expect(avisos()).toContain(`trofeu:${id}`)
    expect(s().trofeus[id]).toBe(AGORA)
  })
  it('ganho uma vez, fica com a data e não avisa de novo, mesmo perdendo a condição', () => {
    poe({ dias: seguidos(3), trofeus: { fogo3: 5 } })
    confere()
    expect(avisos()).toEqual([])
    useStore.setState({ dias: {} })
    confere()
    expect(s().trofeus).toEqual({ fogo3: 5 })
  })
  it('hoje sem treino ainda não quebra a sequência', () => {
    const { [HOJE]: _hoje, ...ontem } = seguidos(4)
    poe({ dias: ontem })
    confere()
    expect(avisos()).toEqual(['trofeu:fogo3'])
  })
  it('importar confere na hora; editar e apagar, não', () => {
    s().saveSong(musica)
    expect(avisos()).toEqual(['trofeu:importou'])
    useStore.setState({ dias: seguidos(3) })
    s().editSong('m', { titulo: 'x' })
    s().removeSong('m')
    expect(avisos()).toEqual(['trofeu:importou'])
    expect(s().musicas).toEqual([])
  })
})
