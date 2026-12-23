import { beforeEach, describe, expect, it } from 'vitest'
import { LIBRARY } from '../src/music/chords'
import { dayKey } from '../src/regras/dias'
import { setlist, songForToday } from '../src/regras/setlist'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'

const s = () => useStore.getState()
const agora = { nivel: 2, ultimo: Date.now() }

describe('treino no store', () => {
  beforeEach(() => s().restore({ ...EMPTY, comecou: true, chords: { Em: agora, E: agora, Am: agora, G: agora } }))

  it('o plano do dia não muda quando um item é concluído', () => {
    s().planSetlist()
    const plano = s().setlist.plano!
    s().recordChange('Em / G', 80)
    s().logAttempt('aranha', { v: 90, juiz: 'mic' })
    s().checkSetlist('troca')
    s().planSetlist()
    expect(s().setlist.plano).toEqual(plano)
    expect(s().setlist.feitos).toEqual(['troca'])
  })
  it('num dia novo o plano é refeito e os feitos zeram', () => {
    useStore.setState({ setlist: { dia: '2020-01-01', feitos: ['afinar'], plano: [] } })
    s().planSetlist()
    expect(s().setlist.dia).toBe(dayKey(Date.now()))
    expect(s().setlist.feitos).toEqual([])
    expect(s().setlist.plano!.length).toBeGreaterThan(3)
  })
  it('o que foi feito antes de abrir o Treino continua feito', () => {
    s().checkSetlist('musica')
    s().planSetlist()
    expect(s().setlist.feitos).toEqual(['musica'])
  })
  it('guarda a tentativa, reconhece recorde e paga mais por ele', () => {
    const a = s().logAttempt('aranha', { v: 70, juiz: 'mic' })
    const b = s().logAttempt('aranha', { v: 65, juiz: 'mic' })
    const c = s().logAttempt('aranha', { v: 75, juiz: 'mic' })
    expect([a.feito, b.feito, c.feito]).toEqual(['primeira', null, 'recorde'])
    expect(c.fas).toBeGreaterThan(b.fas)
    expect(s().treinos.aranha.map((t) => t.v)).toEqual([70, 65, 75])
  })
  it('a música do dia é a mesma de manhã e à noite', () => {
    const musica = (h: number) => setlist({ ...EMPTY }, undefined, new Date(2026, 11, 23, h).getTime()).at(-1)!.rota
    expect(musica(23)).toEqual(musica(8))
  })
})

it('a música do dia roda por tudo que já dá para tocar', () => {
  const ano = (known: string[]) => new Set(Array.from({ length: 365 }, (_, d) => songForToday(known, d).id)).size
  expect(ano([])).toBeGreaterThanOrEqual(3)
  expect(ano(LIBRARY.flatMap((g) => g.acordes))).toBeGreaterThan(6)
})
