// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** O relógio do áudio anda junto com o relógio de mentira do Vitest. */
const som = vi.hoisted(() => ({ zero: 0, volume: [] as number[], latency: 0 }))
vi.mock('../src/audio/engine', async (real) => ({
  ...(await real<object>()),
  engine: new Proxy({}, {
    get: (_, k) => (k === 'now' ? (Date.now() - som.zero) / 1000 : k === 'latency' ? som.latency : k === 'setDrumVolume' ? (v: number) => void som.volume.push(v) : () => {}),
    set: () => true,
  }),
}))
const cheia = vi.hoisted(() => ({ pedidos: 0 }))
vi.mock('../src/ui/telaCheia', () => ({ entraTelaCheia: () => void cheia.pedidos++ }))

import { mic, type MicFrame } from '../src/audio/mic'
import type { Evento } from '../src/log/eventos'
import { log } from '../src/log/log'
import { chordChart, type Chart } from '../src/music/chart'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import type { Mode } from '../src/tipos/modo'
import { usePlayer } from '../src/ui/usePlayer'

/**
 * A ligação entre a tela e quem toca, com o relógio na mão do teste. Foi escrito antes de a sessão sair do React. A volta
 * em si, com som de guitarra, está em sessao.test.ts.
 */
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
// A 0,8 da velocidade, que é como o player abre, um tempo dura um segundo.
const chart = chordChart('Em|G|D|C', 'baixo4', { bpm: 75 })
const LARGADA = 4.12
const caixa = document.createElement('div')
document.body.append(caixa)
let raiz: ReturnType<typeof createRoot>
let p: ReturnType<typeof usePlayer>
let eventos: Evento[] = []
let mostrados: number[] = []
const guitarra = { strum: vi.fn(), erra: vi.fn() }
const espia = (x: typeof p) => {
  p = x
  ;(p.hud.guitar as { current: unknown }).current = guitarra
}
function Tela({ c, ...o }: { c: Chart } & Parameters<typeof usePlayer>[1]) {
  espia(usePlayer(c, o))
  return <button>botão</button>
}
const abre = async (avaliar: Mode, o: Parameters<typeof usePlayer>[1] = {}, c = chart) => {
  useStore.getState().restore({ ...EMPTY, comecou: true, avaliar })
  await act(async () => raiz.render(<Tela c={c} onEvent={(i) => mostrados.push(i)} {...o} />))
}
const comeca = () => act(async () => { await p.start() })
const anda = (s: number) => act(async () => void vi.advanceTimersByTime(s * 1000))
/** Diz se o app tomou a tecla para si. */
const tecla = async (tipo: 'keydown' | 'keyup' = 'keydown', alvo: Element = document.body) => {
  const e = new KeyboardEvent(tipo, { code: 'Space', bubbles: true, cancelable: true })
  await act(async () => void alvo.dispatchEvent(e))
  return e.defaultPrevented
}
const tipos = () => eventos.map((e) => e.tipo)
const de = <T extends Evento['tipo']>(t: T) => eventos.filter((e): e is Extract<Evento, { tipo: T }> => e.tipo === t)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame'], now: 1e12 })
  Object.assign(som, { zero: Date.now(), volume: [], latency: 0 })
  cheia.pedidos = 0
  eventos = []
  mostrados = []
  guitarra.strum.mockClear()
  guitarra.erra.mockClear()
  vi.spyOn(log, 'ev').mockImplementation((e) => void eventos.push(e))
  raiz = createRoot(caixa)
})
afterEach(async () => {
  await act(async () => raiz.unmount())
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('uma volta', () => {
  it('batendo no ritmo: conta, acompanha, avalia e registra', async () => {
    await abre('toque')
    await comeca()
    expect([p.hud.playing, p.hud.count, cheia.pedidos]).toEqual([true, 0, 1])
    await anda(1)
    expect([p.hud.count, p.hud.marks.notes.length > 0]).toEqual([1, true])
    await anda(LARGADA - 1)
    act(() => p.tap())
    await anda(0.05)
    expect(p.hud.count).toBe(0)
    expect(p.hud.tally).toMatchObject({ otimo: 1, erro: 0 })
    expect(p.hud.crowd).toBeCloseTo(0.55)
    expect(mostrados).toEqual([0])
    expect(guitarra.strum).toHaveBeenLastCalledWith(chart.events[0].notes)
    await anda(1.05)
    act(() => p.tap())
    await anda(1.2)
    expect(p.hud.respostas.slice(0, 3).map((o) => o?.v)).toEqual(['otimo', 'bom', 'erro'])
    expect(mostrados).toEqual([0, 1, 2])
    await anda(20)
    expect(p.hud.playing).toBe(false)
    expect(p.result).toMatchObject({ mudo: false, puladas: 0, spot: { from: 1, to: 3 } })
    expect(p.result!.score).toBeCloseTo(1.7 / 16)
    expect(tipos()).toEqual(['tentativa', ...Array(16).fill('nota'), 'fim'])
    expect(de('tentativa')[0]).toMatchObject({ tid: p.last.current, modo: 'toque', bpm: 75, velocidade: 0.8, compassos: 4, eventos: 16, repetir: false, guia: true, bateria: true, clique: false, entrada: '', cabo: false })
    expect(de('nota')[1]).toMatchObject({ i: 1, tempo: 1, compasso: 0, v: 'bom', motivo: 'atrasado', bpm: 60, modo: 'toque', ouvindo: true, alvo: { acorde: 'Em' }, anterior: 'Em' })
    expect(de('fim')[0]).toMatchObject({ completa: true, otimo: 1, bom: 1, erro: 14, sequencia: 2, ms: 20_625 })
  })
  it('sem nenhuma batida a volta não vale', async () => {
    await abre('toque')
    await comeca()
    await anda(25)
    expect(p.result).toMatchObject({ mudo: true })
    expect(de('fim')[0].nota).toBeNull()
  })
  it('só tocar: não dá nota, e em loop não acaba sozinho', async () => {
    await abre('livre')
    await comeca()
    await anda(25)
    expect(p.result).toEqual({ score: null, spot: null, mudo: false, puladas: 0 })
    act(() => p.hud.c.setLoop(true))
    await comeca()
    expect(p.result).toBeNull()
    await anda(40)
    expect(p.hud.playing).toBe(true)
    await act(async () => p.stop())
    expect(p.hud.playing).toBe(false)
    expect(p.result).toEqual({ score: null, spot: null })
    expect(de('fim').map((f) => f.completa)).toEqual([true, false])
  })
  it('o atraso aprendido numa volta vale na próxima, no mesmo modo', async () => {
    await abre('toque')
    const volta = async () => {
      await comeca()
      await anda(LARGADA + 0.1)
      for (let i = 0; i < 16; i++) {
        act(() => p.tap())
        await anda(1)
      }
      await anda(2)
      return de('nota').splice(-16)[0].v
    }
    expect([await volta(), await volta()]).toEqual(['bom', 'otimo'])
  })
  it('um pedaço da música registra o compasso da música inteira', async () => {
    await abre('toque', { trecho: [8, 12] })
    await comeca()
    await anda(LARGADA + 5.1)
    expect(de('tentativa')[0].trecho).toEqual([8, 12])
    expect(de('nota').map((n) => n.compasso)).toEqual([8, 8, 8, 8, 9])
  })
})

describe('parar', () => {
  it('no meio volta ao começo e registra que não terminou, uma vez só', async () => {
    await abre('toque')
    await comeca()
    await anda(LARGADA + 2)
    await act(async () => p.hud.c.toggle())
    expect([p.hud.playing, p.hud.count, p.hud.frame.last, p.hud.outcome.last]).toEqual([false, 0, [0, 0], [-1, null]])
    expect(p.result).toBeNull()
    await act(async () => p.stop())
    expect(de('fim').map((f) => f.completa)).toEqual([false])
  })
  it('sair da tela, trocar de música ou esconder a aba também para', async () => {
    await abre('livre')
    await comeca()
    await abre('livre', {}, chordChart('Am|C', 'baixo4', { bpm: 75 }))
    expect([p.hud.playing, de('fim').length]).toEqual([false, 1])
    await comeca()
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')))
    expect([p.hud.playing, de('fim').length]).toEqual([false, 2])
    await comeca()
    await act(async () => raiz.render(null))
    expect(de('fim').length).toBe(3)
  })
})

describe('ir para outro ponto', () => {
  it('parada, larga dali; tocando, larga de novo e não conta o que pulou', async () => {
    await abre('toque')
    act(() => p.hud.vai(8))
    expect([p.hud.frame.last, mostrados.at(-1)]).toEqual([[8, 0], 8])
    await comeca()
    await anda(LARGADA)
    act(() => p.tap())
    await anda(0.05)
    expect(p.hud.respostas.findIndex(Boolean)).toBe(8)
    act(() => p.hud.vai(12))
    expect(p.hud.tally).toMatchObject({ otimo: 1, erro: 0 })
    await anda(1)
    expect([p.hud.count, p.hud.frame.last?.[1]]).toEqual([1, 12])
    await anda(12)
    expect(p.result?.puladas).toBe(11)
  })
  it('parar no meio volta para onde largou', async () => {
    await abre('livre')
    act(() => p.hud.vai(8))
    await comeca()
    await anda(LARGADA + 2)
    await act(async () => p.hud.c.toggle())
    expect(p.hud.frame.last).toEqual([8, 0])
  })
})

describe('entrada de áudio', () => {
  const escuta = () => {
    const x = { quadro: null as ((f: MicFrame) => void) | null, perda: () => {}, fechou: 0 }
    vi.spyOn(mic, 'listen').mockImplementation(async (f, perda) => {
      x.quadro = f
      x.perda = perda!
      return () => void x.fechou++
    })
    return x
  }
  it('cabo solto no meio: para, avisa e fecha a entrada', async () => {
    const x = escuta()
    await abre('mic')
    await comeca()
    expect([p.hud.playing, som.volume.at(-1), de('tentativa')[0].guia]).toEqual([true, 0.4, false])
    await act(async () => x.perda())
    expect([p.hud.playing, x.fechou, som.volume.at(-1)]).toEqual([false, 1, 0.75])
    expect(p.error).toContain('desconectada')
    await comeca()
    expect(p.error).toBe('')
  })
  it('pelo cabo a guia toca junto e a banda não baixa', async () => {
    escuta()
    await abre('mic')
    act(() => useStore.setState({ cabo: true, entrada: { id: 'x', nome: 'Linha' } }))
    await comeca()
    expect([som.volume.at(-1), de('tentativa')[0]]).toMatchObject([0.75, { guia: true, cabo: true, entrada: 'Linha' }])
  })
  it('entrada que não abre: sem cabo segue sem avaliar, com cabo para e mantém a escolha', async () => {
    vi.spyOn(mic, 'listen').mockRejectedValue(new DOMException('', 'NotAllowedError'))
    await abre('mic')
    await comeca()
    expect([p.hud.playing, p.hud.c.mode, de('tentativa')[0].modo]).toEqual([true, 'livre', 'livre'])
    expect(p.error).toContain('bloqueou')
    await abre('mic')
    await act(async () => p.stop())
    act(() => useStore.setState({ cabo: true, avaliar: 'mic' }))
    await comeca()
    expect([p.hud.playing, p.hud.c.mode, de('tentativa').length]).toEqual([false, 'mic', 1])
  })
  it('desistir enquanto o navegador pede permissão não deixa a entrada aberta nem começa', async () => {
    let libera: (fecha: () => void) => void
    vi.spyOn(mic, 'listen').mockReturnValue(new Promise((r) => (libera = r)))
    await abre('mic')
    let fim: Promise<void>
    act(() => void (fim = p.start()))
    await act(async () => p.stop())
    const fecha = vi.fn()
    await act(async () => {
      libera!(fecha)
      await fim
    })
    expect(fecha).toHaveBeenCalledOnce()
    expect([p.hud.playing, tipos(), cheia.pedidos]).toEqual([false, [], 0])
  })
})

describe('barra de espaço', () => {
  it('começa e para; num botão em foco, não faz nada', async () => {
    await abre('livre')
    expect(await tecla('keydown', caixa.querySelector('button')!)).toBe(false)
    expect(p.hud.playing).toBe(false)
    expect(await tecla()).toBe(true)
    expect(p.hud.playing).toBe(true)
    expect(await tecla()).toBe(true)
    expect(p.hud.playing).toBe(false)
  })
  it('batendo no ritmo é sempre batida, mesmo com um botão em foco', async () => {
    await abre('toque')
    await comeca()
    await anda(LARGADA)
    expect(await tecla('keydown', caixa.querySelector('button')!)).toBe(true)
    expect(await tecla('keyup')).toBe(true)
    expect([p.hud.playing, p.hud.tally.otimo]).toEqual([true, 1])
  })
  it('quem controla as voltas decide o que ela faz com a música parada', async () => {
    const onPlay = vi.fn()
    await abre('livre', { onPlay })
    await tecla()
    expect([onPlay.mock.calls.length, p.hud.playing]).toEqual([1, false])
  })
})

it('mudar velocidade e interruptores vale na hora', async () => {
  await abre('livre')
  await comeca()
  await anda(LARGADA + 0.05)
  act(() => p.hud.c.step(1))
  act(() => p.hud.c.step(1))
  expect(p.hud.c.speed).toBe(1)
  await anda(4)
  expect(p.hud.frame.last![0]).toBeCloseTo(5.05, 1)
})
