// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { criarConta, entrar, limparAqui, sincronizar, useConta } from '../src/conta/conta'
import { useGravacao } from '../src/state/gravacao'
import { EMPTY } from '../src/state/progress'
import { SALVO } from '../src/state/chaves'
import { getSave, useStore } from '../src/state/store'
import type { ImportedSong, Save } from '../src/tipos/salvo'

/** O jsonb do Postgres devolve as chaves por tamanho e depois por ordem alfabética. */
const jsonb = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(jsonb) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.length - b.length || (a < b ? -1 : 1)).map(([k, x]) => [k, jsonb(x)])) : v

type Doc = Partial<Save>
let conta: { id: string; versao: number; dados: Doc | null }
let puts = 0
let perdeResposta = false
let semRede = false
const json = (status: number, b: unknown) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } })
vi.stubGlobal('fetch', async (url: string, o: { method: string; body?: string }) => {
  if (semRede) throw new Error('rede')
  if (url.endsWith('/progresso')) {
    if (o.method === 'GET') return json(200, conta)
    const p = JSON.parse(o.body!) as { versao: number; dados: Doc }
    if (p.versao !== conta.versao) return json(409, conta)
    puts++
    conta = { ...conta, versao: conta.versao + 1, dados: jsonb(p.dados) as Doc }
    if (perdeResposta) {
      perdeResposta = false
      throw new Error('rede')
    }
    return json(200, { versao: conta.versao })
  }
  if (url.endsWith('/eventos')) return json(200, { recusados: [] })
  if (url.endsWith('/sair')) return new Response(null, { status: 204 })
  return json(200, { id: conta.id, nome: 'x' })
})

const musica = (id: string): ImportedSong => ({ id, titulo: id, artista: '', texto: '', bpm: 90, batida: 'baixo4', tempos: 4, em: 1 })
const licao = { status: 'feita' as const, palhetas: 2, em: 5 }
const poe = (s: Partial<Save>) => useStore.setState(s)
const outroAparelho = (d: Doc) => (conta = { ...conta, versao: conta.versao + 1, dados: jsonb({ ...conta.dados, ...d }) as Doc })

describe('sincronia com a conta', () => {
  beforeEach(async () => {
    semRede = perdeResposta = false
    localStorage.clear()
    useStore.getState().restore({ ...EMPTY, comecou: true })
    conta = { id: 'c1', versao: 0, dados: null }
    await criarConta({ nome: 'x', senha: 'x' })
    puts = 0
  })

  it('app parado não grava nada', async () => {
    poe({ lessons: { a: licao }, musicas: [musica('m1')], treinos: { aranha: [{ em: 1, v: 60, juiz: 'mic', de: [9, 10] }] } })
    for (let i = 0; i < 4; i++) await sincronizar()
    expect(puts).toBe(1)
  })
  it('entrada de áudio, jeito da pista, volumes e plano do dia ficam no aparelho', async () => {
    poe({ cabo: true, avaliar: 'mic', avaliarTreino: 'livre', entrada: { id: 'c', nome: 'Cube Baby' }, pista: { sentido: 'horizontal', acorde: 'nome', efeitos: false }, volumes: { gravacao: 1.5, guia: 0.2, bateria: 1, clique: 1 }, setlist: { ...getSave().setlist, plano: [] } })
    await sincronizar()
    expect(puts).toBe(0)
    expect(JSON.stringify(conta.dados)).not.toMatch(/Cube Baby|plano|pista|volumes|avaliar/)
    outroAparelho({ fas: 10 })
    await sincronizar()
    expect(getSave()).toMatchObject({ fas: 10, cabo: true, avaliar: 'mic', avaliarTreino: 'livre', entrada: { nome: 'Cube Baby' }, pista: { sentido: 'horizontal', acorde: 'nome' }, volumes: { gravacao: 1.5, guia: 0.2 } })
  })
  it('o que foi apagado não volta quando outro aparelho sincronizou no meio', async () => {
    poe({ musicas: [musica('m1'), musica('m2')], lessons: { a: { ...licao, status: 'sabia' } } })
    await sincronizar()
    outroAparelho({ fas: 10 })
    useStore.getState().removeSong('m1')
    poe({ lessons: {} })
    await sincronizar()
    expect(getSave().musicas.map((m) => m.id)).toEqual(['m2'])
    expect(conta.dados).toMatchObject({ fas: 10, lessons: {} })
  })
  it('uma aba com memória velha não apaga o que a outra fez', async () => {
    const velha = getSave()
    useStore.getState().finishLesson('conheca', 1)
    await sincronizar()
    const gravado = localStorage.getItem(SALVO)!
    // A outra aba: memória de antes, mas o mesmo navegador.
    poe(velha)
    localStorage.setItem(SALVO, gravado)
    await sincronizar()
    expect(Object.keys(conta.dados!.lessons!)).toEqual(['conheca'])
    expect(getSave().fas).toBeGreaterThan(0)
  })
  it('gravou no servidor e a resposta se perdeu: não conta em dobro', async () => {
    poe({ fas: 100, dias: { d: 600 } })
    await sincronizar()
    poe({ fas: 200, dias: { d: 1200 } })
    perdeResposta = true
    await sincronizar()
    expect(useConta.getState().estado).toBe('esperando')
    poe({ dias: { d: 1205 } })
    await sincronizar()
    expect(getSave()).toMatchObject({ fas: 200, dias: { d: 1205 } })
    expect(conta.dados).toMatchObject({ fas: 200, dias: { d: 1205 } })
  })
  describe('sem espaço no navegador', () => {
    let recusas = 0
    /** localStorage de verdade por baixo, que recusa o que `cheio` disser. */
    const apertado = (cheio: (k: string, v: string) => boolean) => {
      const real = localStorage
      recusas = 0
      vi.stubGlobal('localStorage', {
        getItem: (k: string) => real.getItem(k),
        removeItem: (k: string) => real.removeItem(k),
        setItem: (k: string, v: string) => {
          if (cheio(k, v)) {
            recusas++
            throw new DOMException('cheio', 'QuotaExceededError')
          }
          real.setItem(k, v)
        },
      })
      return () => vi.stubGlobal('localStorage', real)
    }

    it('o vínculo não cabe: os fãs não crescem sozinhos', async () => {
      const solta = apertado((k, v) => k !== SALVO && v.includes('"fas"'))
      for (let i = 1; i <= 5; i++) {
        poe({ fas: 100 * i })
        await sincronizar()
      }
      solta()
      expect(recusas).toBeGreaterThan(5)
      expect(getSave().fas).toBe(500)
      expect(conta.dados!.fas).toBe(500)
    })
    it('o progresso não cabe: o treino novo fica na memória e sobe para a conta', async () => {
      const solta = apertado((k) => k === SALVO)
      useStore.getState().finishLesson('conheca', 1)
      expect(useGravacao.getState().falhou).toBe(true)
      await sincronizar()
      expect(Object.keys(getSave().lessons)).toEqual(['conheca'])
      expect(Object.keys(conta.dados!.lessons!)).toEqual(['conheca'])
      solta()
      expect(recusas).toBeGreaterThan(1)
      poe({ meta: 20 })
      expect(useGravacao.getState().falhou).toBe(false)
      expect(localStorage.getItem(SALVO)).toContain('conheca')
    })
    it('solta as cópias da sincronia para o progresso caber', async () => {
      poe({ fas: 50 })
      await sincronizar()
      const solta = apertado((k) => k === SALVO && !!localStorage.getItem('guitar-pratice-tracker-conta')?.includes('"fas"'))
      poe({ fas: 90 })
      solta()
      expect(recusas).toBe(1)
      expect(useGravacao.getState().falhou).toBe(false)
      expect(localStorage.getItem(SALVO)).toContain('"fas":90')
      await sincronizar()
      expect([getSave().fas, conta.dados!.fas]).toEqual([90, 90])
    })
  })
  it('limpar este navegador não mexe na conta', async () => {
    poe({ fas: 500, lessons: { a: licao } })
    await sincronizar()
    await limparAqui()
    await sincronizar()
    expect(getSave()).toEqual(EMPTY)
    expect(conta.dados).toMatchObject({ fas: 500, lessons: { a: { status: 'feita' } } })
    await entrar({ nome: 'x', senha: 'x' })
    expect(getSave().fas).toBe(500)
  })
  it('limpar sem rede também não', async () => {
    poe({ fas: 500 })
    await sincronizar()
    semRede = true
    await limparAqui()
    semRede = false
    await sincronizar()
    expect(conta.dados).toMatchObject({ fas: 500 })
    expect(useConta.getState().nome).toBeNull()
  })
  it('conta apagada e refeita com o mesmo nome: o treino daqui sobe inteiro', async () => {
    poe({ fas: 300, musicas: [musica('m1')] })
    await sincronizar()
    conta = { id: 'c2', versao: 0, dados: null }
    await entrar({ nome: 'x', senha: 'x' })
    expect(conta.dados).toMatchObject({ fas: 300, musicas: [{ id: 'm1' }] })
  })
})
