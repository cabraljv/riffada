// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const audio = vi.hoisted(() => ({ now: 0, cliques: 0, bateria: 0, guia: [] as number[][] }))
vi.mock('../src/audio/engine', async (real) => ({
  ...(await real<object>()),
  engine: new Proxy({}, { get: (_, k) => (
    k === 'now' ? audio.now : k === 'latency' ? 0
    : k === 'click' ? () => void audio.cliques++ : k === 'drum' ? () => void audio.bateria++
    : k === 'strum' ? (n: { string: number; fret: number }[]) => void audio.guia.push(n.map((x) => x.fret)) : () => {}
  ) }),
}))
vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))

import { engine } from '../src/audio/engine'
import { Judge } from '../src/audio/judge'
import { Transport } from '../src/audio/transport'
import { chordChart, comAfinacao } from '../src/music/chart'
import { PADRAO } from '../src/music/afinacao'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import { Player } from '../src/ui/Player'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const chart = chordChart('Em|G|D|C', 'baixo4', { bpm: 60 })
const tick = (t: Transport) => (t as unknown as { tick: () => void }).tick()

describe('juiz depois de um pulo', () => {
  const novo = () => {
    const j = new Judge(chart.events, (i) => chart.events[i].beat, () => {})
    const toca = (de: number, ate: number) => { for (let i = de; i < ate; i++) j.tap(i) }
    return { j, toca }
  }
  it('voltar apaga só a resposta do que vai ser tocado de novo', () => {
    const { j, toca } = novo()
    toca(0, 6)
    j.expire(8.5)
    expect(j.tally).toMatchObject({ otimo: 6, erro: 3 })
    j.vai(4)
    expect(j.tally).toMatchObject({ otimo: 4, erro: 0, combo: 0, melhor: 6 })
    toca(4, 16)
    expect([j.tally.otimo, j.score, j.puladas]).toEqual([16, 1, 0])
  })
  it('o que foi pulado não é erro nem pega batida, e voltar traz de volta', () => {
    const { j, toca } = novo()
    toca(0, 2)
    j.vai(12)
    j.tap(11)
    j.expire(11.5)
    expect([j.tally.otimo, j.tally.erro, j.puladas]).toEqual([2, 0, 10])
    j.vai(2)
    expect(j.puladas).toBe(0)
    toca(2, 16)
    expect(j.tally.otimo).toBe(16)
  })
})

describe('largar do meio', () => {
  beforeEach(() => void Object.assign(audio, { now: 0, cliques: 0, bateria: 0, guia: [] }))
  const novo = (c = chart) => new Transport({ chart: c, speed: 1, loop: false, guide: true, drums: true, click: false, onEnd: () => {} }, engine)
  it('conta um compasso inteiro, sem bateria nem guia, e só então entra', () => {
    const t = novo()
    t.play(8)
    for (; audio.now < 3.9; audio.now += 0.05) tick(t)
    expect(audio.cliques).toBe(4)
    expect([audio.bateria, audio.guia.length]).toEqual([0, 0])
    for (; audio.now < 4.3; audio.now += 0.05) tick(t)
    expect(audio.bateria).toBeGreaterThan(0)
    expect(audio.guia).toEqual([[0, 2, 3, 2]])
    t.stop()
  })
  it('com capotraste ou outra afinação a guia soa junto com a guitarra da pessoa', () => {
    const t = novo(comAfinacao(chart, PADRAO, 2))
    t.play(8)
    for (; audio.now < 4.3; audio.now += 0.05) tick(t)
    expect(audio.guia[0]).toEqual([2, 4, 5, 4])
    t.stop()
  })
})

describe('linha do tempo na tela', () => {
  const caixa = document.createElement('div')
  document.body.append(caixa)
  let raiz: ReturnType<typeof createRoot>
  const plays: number[] = []
  const vivos = new Set<Transport>()
  const { play, stop } = Transport.prototype
  const linha = () => caixa.querySelector<HTMLElement>('[role=slider]')!
  const tecla = (key: string) => act(async () => void linha().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })))
  const tocar = () => act(async () => caixa.querySelector<HTMLElement>('.play')!.click())
  beforeEach(async () => {
    plays.length = 0
    vi.spyOn(Transport.prototype, 'play').mockImplementation(function (this: Transport, x) { vivos.add(this); plays.push(x ?? 0); play.call(this, x) })
    vi.spyOn(Transport.prototype, 'stop').mockImplementation(function (this: Transport) { vivos.delete(this); stop.call(this) })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) as never)
    useStore.getState().restore({ ...EMPTY, comecou: true, avaliar: 'livre' })
    raiz = createRoot(caixa)
    await act(async () => raiz.render(<Player linha chart={chart} onDone={() => {}} />))
  })
  afterEach(async () => {
    await act(async () => raiz.unmount())
    expect(vivos.size).toBe(0)
    vi.restoreAllMocks()
  })
  it('parada, escolhe de onde a música começa', async () => {
    await tecla('End')
    expect(linha().getAttribute('aria-valuetext')).toBe('Compasso 4, C, de 4')
    await tocar()
    expect(plays).toEqual([12])
  })
  it('tocando, volta sem parar e sem somar outra banda', async () => {
    await tecla('End')
    await tocar()
    await tecla('ArrowLeft')
    await tecla('Home')
    expect(plays).toEqual([12, 8, 0])
    expect(vivos.size).toBe(1)
  })
  it('clicar num compasso leva para o começo dele', async () => {
    linha().getBoundingClientRect = () => ({ left: 0, width: 400 }) as DOMRect
    const ponteiro = (tipo: string, clientX: number) => act(async () => void linha().dispatchEvent(new PointerEvent(tipo, { clientX, bubbles: true, pointerType: 'mouse' })))
    await tocar()
    await ponteiro('pointerdown', 350)
    await ponteiro('pointermove', 260)
    expect(plays).toEqual([0])
    expect(caixa.querySelector('.linha-balao')?.textContent).toBe('Compasso 3, D')
    await ponteiro('pointerup', 260)
    expect(plays).toEqual([0, 8])
  })
})
