// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/audio/engine', async (real) => ({ ...(await real<object>()), engine: new Proxy({}, { get: (_, k) => (k === 'now' || k === 'latency' ? 0 : () => {}) }) }))
vi.mock('../src/ui/Player', () => ({ Player: ({ children }: { children?: React.ReactNode }) => <div>PALCO{children}</div> }))
vi.mock('../src/ui/Tuner', () => ({ Tuner: (p: { cordas: number[]; confere: boolean; pular: { faz: () => void } }) => <button data-confere={p.confere} onClick={p.pular.faz}>AFINADOR {p.cordas.join()}</button> }))
vi.mock('../src/ui/useGravacao', () => ({ useGravacao: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))
vi.mock('../src/ui/Patch', () => ({ Picks: () => null }))

import { OuvidoDeAcorde } from '../src/audio/batida'
import { SONGS } from '../src/data/songs'
import { PADRAO, VALE } from '../src/music/afinacao'
import { faltam, paraAquecer, seguinte } from '../src/music/aquecimento'
import { chordNotes, taxaDe, uniqueChords } from '../src/music/chart'
import { LIBRARY } from '../src/music/chords'
import { arrange } from '../src/music/simplify'
import { MySong } from '../src/pages/musicas/Minha'
import { SongPage } from '../src/pages/musicas/Pronta'
import { useAfinacao } from '../src/state/afinacao'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import { escuta, grava } from './guitarrista'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const caixa = document.createElement('div')
document.body.append(caixa)
let raiz: ReturnType<typeof createRoot>
let agora = 0
const abre = (tela: React.ReactNode) => act(async () => raiz.render(tela))
const botao = (nome: string) => [...caixa.querySelectorAll('button')].find((b) => b.textContent?.includes(nome))
const clica = (nome: string) => act(async () => botao(nome)!.click())
const espera = (ms: number) => act(async () => void (agora += ms, vi.advanceTimersByTime(ms)))
const tem = (t: string) => !!caixa.textContent?.includes(t)
const afinada = (cordas = PADRAO, em = Date.now()) => useAfinacao.setState({ conferida: { em, cordas } })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  vi.spyOn(performance, 'now').mockImplementation(() => agora)
  useStore.getState().restore({ ...EMPTY, comecou: true, avaliar: 'livre' })
  useAfinacao.setState({ conferida: null })
  raiz = createRoot(caixa)
})
afterEach(async () => {
  await act(async () => raiz.unmount())
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const musica = SONGS.find((s) => uniqueChords(s.chart).length === 3)!
const riff = SONGS.find((s) => s.tipo === 'riff')!
/** Toca o que a carta pede até a música abrir; devolve a ordem das cartas. */
async function aquece() {
  const ordem: string[] = []
  for (let i = 0; i < 40 && botao('Ir para a música')!.disabled; i++) {
    ordem.push(caixa.querySelector('.carta:not(.carta-atras, .carta-foi) strong')!.textContent!)
    await clica('Toquei')
    await espera(1000)
  }
  return ordem
}

describe('antes da música', () => {
  it('só abre depois de afinar e de tocar cada acorde duas vezes', async () => {
    await abre(<SongPage id={musica.id} />)
    expect([tem('AFINADOR'), tem('PALCO')]).toEqual([true, false])
    await clica('AFINADOR')
    expect([tem('AFINADOR'), tem('PALCO')]).toEqual([false, false])
    expect(botao('Ir para a música')!.disabled).toBe(true)
    const ordem = await aquece()
    expect(ordem).toEqual(uniqueChords(musica.chart).flatMap((c) => [c, c]))
    // Um instante para comemorar, e a música abre sem ninguém clicar.
    expect([tem('PALCO'), tem('A música já vai abrir')]).toEqual([false, true])
    await espera(700)
    expect(tem('PALCO')).toBe(true)
  })
  it('escolher um acorde na lista segura a música até clicar', async () => {
    afinada()
    await abre(<SongPage id={musica.id} />)
    await aquece()
    await act(async () => caixa.querySelector<HTMLButtonElement>('.aquece-lista button')!.click())
    await espera(3000)
    expect(tem('PALCO')).toBe(false)
    await clica('Ir para a música')
    expect(tem('PALCO')).toBe(true)
  })
  it('toque duplo no botão vale um só', async () => {
    afinada()
    await abre(<SongPage id={musica.id} />)
    await clica('Toquei')
    await clica('Toquei')
    expect(tem('1 de 2')).toBe(true)
  })
  it('afinada há menos de 30 minutos, não pede de novo; depois disso, pede', async () => {
    afinada(PADRAO, Date.now() - VALE + 60_000)
    await abre(<SongPage id={riff.id} />)
    expect(tem('PALCO')).toBe(true)
    await act(async () => raiz.unmount())
    raiz = createRoot(caixa)
    afinada(PADRAO, Date.now() - VALE - 1)
    await abre(<SongPage id={riff.id} />)
    expect(botao('AFINADOR')!.dataset.confere).toBe('true')
  })
  it('música em outra afinação pede para afinar, mesmo com a conferência em dia', async () => {
    afinada()
    useStore.setState({ musicas: [{ id: 'x', titulo: 'X', artista: '', texto: 'Afinação: D A D G B E\n\nD   G\noi  oi', bpm: 90, batida: 'baixo4', tempos: 4, em: 0 }] })
    await abre(<MySong id="x" />)
    expect(botao('AFINADOR')!.textContent).toContain('38,45')
    expect(botao('AFINADOR')!.dataset.confere).toBe('false')
  })
  it('trocar para uma versão com acorde novo fecha a música de novo', async () => {
    afinada()
    await abre(<SongPage id={musica.id} />)
    await clica('Power chords')
    expect((await aquece()).every((c) => c.endsWith('5'))).toBe(true)
    await clica('Ir para a música')
    expect(tem('PALCO')).toBe(true)
    await clica('Original')
    expect(tem('PALCO')).toBe(false)
  })
})

it('a próxima carta é a que falta, dando a volta', () => {
  expect(seguinte(['A', 'D', 'E'], { E: 2 }, 'E')).toBe('A')
  expect(seguinte(['A', 'D', 'E'], { A: 2, D: 2, E: 1 }, 'D')).toBe('E')
  expect(seguinte(['A'], { A: 2 }, 'A')).toBeNull()
  expect(faltam(paraAquecer(['A', 'A', 'N.C.']), { A: 1 })).toEqual(['A'])
})

describe('nenhuma música pode travar no aquecimento', () => {
  const todos = LIBRARY.flatMap((g) => g.acordes)
  const vale = (tocado: string, pedido: string, semis = 0) => {
    const ear = new OuvidoDeAcorde()
    let ok = false
    escuta(grava([{ at: 0.3, notes: chordNotes(tocado), semis }], 1.2), (f) => {
      const b = !ok && ear.ouve({ ...f, rate: f.rate * taxaDe(semis) }, pedido, chordNotes(pedido), todos)
      if (b && b.certa && b.valeu) ok = true
    })
    return ok
  }
  const reconhece = (nome: string, semis = 0) => vale(nome, nome, semis)
  it('o app reconhece todo acorde das músicas prontas, em qualquer versão', () => {
    const nomes = new Set(SONGS.flatMap((s) => (['original', 'facil', 'power'] as const).flatMap((v) => arrange(uniqueChords(s.chart), v, { known: [], useCapo: false }).shapes)))
    for (const n of nomes) expect(reconhece(n), n).toBe(true)
  }, 60_000)
  it('mas acorde trocado não conta', () => {
    for (const [tocado, pedido] of [['C', 'Am'], ['Em', 'E'], ['G', 'D'], ['A', 'Am'], ['C', 'C7'], ['D', 'D7']]) expect(vale(tocado, pedido), `${tocado} no lugar de ${pedido}`).toBe(false)
  })
  it('e também com capotraste ou a guitarra mais grave', () => {
    for (const s of [-2, -1, 2, 5]) for (const n of ['Em', 'G', 'C', 'D', 'A5', 'F']) expect(reconhece(n, s), `${n} a ${s}`).toBe(true)
  }, 60_000)
})
