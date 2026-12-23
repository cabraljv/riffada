import { describe, expect, it } from 'vitest'
import { juntar } from '../src/conta/juntar'
import { EMPTY } from '../src/state/progress'
import type { ImportedSong, Save } from '../src/tipos/salvo'

const s = (p: Partial<Save>): Save => ({ ...EMPTY, ...p })
const licao = (palhetas: number, em: number, status: 'feita' | 'sabia' = 'feita') => ({ status, palhetas, em })
const musica = (id: string, em: number, titulo = id): ImportedSong => ({ id, titulo, artista: '', texto: '', bpm: 90, batida: 'baixo4', tempos: 4, em })

describe('juntar dois aparelhos', () => {
  it('primeira vez: une sem contar em dobro', () => {
    const r = juntar(null, s({ fas: 100, dias: { a: 60 }, lessons: { x: licao(1, 5) } }), s({ fas: 300, dias: { a: 90, b: 30 }, lessons: { x: licao(3, 2), y: licao(2, 1) } }))
    expect(r).toMatchObject({ fas: 300, dias: { a: 90, b: 30 }, lessons: { x: { palhetas: 3, em: 5 }, y: { palhetas: 2 } } })
  })
  it('os dois treinaram: soma o que cada um ganhou', () => {
    const base = s({ fas: 100, dias: { a: 60 } })
    expect(juntar(base, s({ fas: 150, dias: { a: 120 } }), s({ fas: 130, dias: { a: 90, b: 40 } }))).toMatchObject({ fas: 180, dias: { a: 150, b: 40 } })
  })
  it('apagar num aparelho vale, e não ressuscita', () => {
    const base = s({ musicas: [musica('m1', 1), musica('m2', 2)], lessons: { x: licao(0, 1, 'sabia') } })
    const r = juntar(base, s({ musicas: [musica('m2', 2)], lessons: {} }), s({ ...base, musicas: [musica('m1', 1), musica('m2', 2), musica('m3', 3)] }))
    expect(r.musicas.map((m) => m.id)).toEqual(['m3', 'm2'])
    expect(r.lessons).toEqual({})
  })
  it('apagar de um lado e editar do outro: a edição ganha', () => {
    const base = s({ musicas: [musica('m1', 1)] })
    expect(juntar(base, s({}), s({ musicas: [musica('m1', 9, 'nova')] })).musicas[0].titulo).toBe('nova')
  })
  it('recorde é o maior, e troféu é o mais antigo', () => {
    const base = s({ trocas: { k: 10 } })
    expect(juntar(base, s({ trocas: { k: 20 }, trofeus: { t: 9 } }), s({ trocas: { k: 15 }, trofeus: { t: 4 } }))).toMatchObject({ trocas: { k: 20 }, trofeus: { t: 4 } })
  })
  it('ajustes seguem quem mudou, mas a entrada de áudio é de cada aparelho', () => {
    const cube = { id: 'c', nome: 'Cube Baby' }
    expect(juntar(s({}), s({ entrada: cube, cabo: true }), s({ canhoto: true, meta: 30, entrada: { id: 'z', nome: 'outro' } }))).toMatchObject({ canhoto: true, meta: 30, entrada: cube, cabo: true })
    expect(juntar(s({ meta: 30 }), s({ meta: 45 }), s({ meta: 30 })).meta).toBe(45)
  })
  it('histórico de treino: une as tentativas dos dois, sem repetir', () => {
    const t = (em: number, v: number) => ({ em, v, juiz: 'mic' as const })
    const base = s({ treinos: { aranha: [t(1, 60)] } })
    const r = juntar(base, s({ treinos: { aranha: [t(1, 60), t(5, 70)] } }), s({ treinos: { aranha: [t(1, 60), t(3, 65)], galope: [t(2, 80)] } }))
    expect(r.treinos.aranha.map((x) => x.v)).toEqual([60, 65, 70])
    expect(r.treinos.galope).toHaveLength(1)
  })
  it('plano do dia: junta os feitos e não perde o plano', () => {
    const plano = [{ id: 'afinar', titulo: 'Afinar', texto: '', minutos: 1, rota: ['treino', 'afinador'], icon: 'afinador' as const }]
    expect(juntar(null, s({ setlist: { dia: 'd', feitos: ['a'], plano } }), s({ setlist: { dia: 'd', feitos: ['b'] } })).setlist).toEqual({ dia: 'd', feitos: ['a', 'b'], plano })
  })
  it('junto com ele mesmo não muda nada', () => {
    const x = s({ fas: 50, dias: { a: 10 }, musicas: [musica('m', 1)], lessons: { l: licao(2, 3) }, setlist: { dia: 'd', feitos: ['a'] } })
    expect(juntar(x, x, x)).toEqual(x)
    expect(juntar(null, x, x)).toEqual(x)
  })
})
