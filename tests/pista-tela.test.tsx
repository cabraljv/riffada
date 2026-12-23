// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))

import { EMPTY_TALLY, Judge, type Outcome } from '../src/audio/judge'
import { chordChart } from '../src/music/chart'
import { SALVO } from '../src/state/chaves'
import { EMPTY, readBackup } from '../src/state/progress'
import { useStore } from '../src/state/store'
import type { Pista } from '../src/tipos/pista'
import { Signal } from '../src/tocar/sinal'
import { AjustesPista } from '../src/ui/hud/AjustesPista'
import { Estrada } from '../src/ui/hud/Estrada'
import { FOGO, type HudState } from '../src/ui/hud/types'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const chart = chordChart('Em|G|D|C', 'baixo4', { bpm: 60 })
const caixa = document.createElement('div')
document.body.append(caixa)
let raiz: ReturnType<typeof createRoot>
const mostra = (x: ReactNode) => act(async () => raiz.render(x))
const clica = (nome: string) => act(async () => [...document.querySelectorAll<HTMLElement>('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent) === nome)!.click())
const marcado = (nome: string) => [...document.querySelectorAll('[role=radio]')].find((b) => b.textContent === nome)?.getAttribute('aria-checked')
const nada = () => {}
const hud = (p: Partial<HudState> = {}): HudState => ({
  chart, playing: true, preparando: false, count: 0, tally: EMPTY_TALLY, crowd: 0.5, marks: { notes: [] }, frets: [1, 4], guitar: null, frame: new Signal(), outcome: new Signal(), respostas: [], vai: nada,
  c: { toggle: nada, speed: 1, step: nada, slowest: false, fastest: false, mode: 'mic', loop: false, setLoop: nada, guide: true, setGuide: nada, drums: true, setDrums: nada, click: false, setClick: nada },
  ...p,
})
const estrada = (p?: Partial<HudState>) => mostra(<Estrada s={hud(p)} input={null} canGuide />)

beforeEach(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, { get: () => () => ({ addColorStop() {}, width: 10 }), set: () => true }) as never)
  useStore.getState().restore({ ...EMPTY, comecou: true })
  raiz = createRoot(caixa)
})
afterEach(async () => {
  await act(async () => raiz.unmount())
  vi.restoreAllMocks()
})

describe('ajustes da pista', () => {
  it('vem deitada e com o nome do acorde, até num backup de antes de existir a escolha', () => {
    expect(useStore.getState().pista).toEqual({ sentido: 'horizontal', acorde: 'nome', efeitos: true })
    const { pista: _, ...antigo } = EMPTY
    expect(readBackup(JSON.stringify(antigo)).pista).toEqual(EMPTY.pista)
  })
  it('o que estava gravado antes passa para o padrão novo, e voltar ao antigo depois vale', async () => {
    const antiga: Pista = { sentido: 'vertical', acorde: 'casas', efeitos: true }
    const abre = async (version: number) => {
      localStorage.setItem(SALVO, JSON.stringify({ state: { ...EMPTY, fas: 90, pista: antiga }, version }))
      await useStore.persist.rehydrate()
      expect(useStore.getState().fas).toBe(90)
      return useStore.getState().pista
    }
    expect(await abre(2)).toEqual(EMPTY.pista)
    expect(await abre(3)).toEqual(antiga)
  })
  it('cada escolha muda só o que diz e fica guardada', async () => {
    await mostra(<AjustesPista />)
    await clica('Vertical')
    expect(useStore.getState().pista).toEqual({ sentido: 'vertical', acorde: 'nome', efeitos: true })
    await clica('Número das casas')
    await act(async () => caixa.querySelector<HTMLElement>('input[type=checkbox]')!.click())
    expect(useStore.getState().pista).toEqual({ sentido: 'vertical', acorde: 'casas', efeitos: false })
    expect([marcado('Horizontal'), marcado('Vertical'), marcado('Número das casas')]).toEqual(['false', 'true', 'true'])
  })
  it('dá para trocar tocando, sem recomeçar', async () => {
    await estrada()
    const canvas = caixa.querySelector('canvas')
    await clica('Ajustes da pista')
    await clica('Horizontal')
    expect(caixa.querySelector('.estrada')!.classList.contains('deitada')).toBe(true)
    expect(caixa.querySelector('canvas')).toBe(canvas)
    await clica('Vertical')
    expect(caixa.querySelector('.estrada')!.classList.contains('deitada')).toBe(false)
  })
})

describe('pegar fogo', () => {
  const juiz = () => {
    const j = new Judge(chart.events, (i) => i, () => {})
    return { j, toca: (i: number, off = 0) => j.tap(i + off) }
  }
  it('conta só as em cheio seguidas', () => {
    const { j, toca } = juiz()
    for (let i = 0; i < 9; i++) toca(i)
    expect(j.tally.cheias).toBe(9)
    toca(9, 0.12)
    expect(j.outcomes[9]?.v).toBe('bom')
    expect([j.tally.combo, j.tally.cheias]).toEqual([10, 0])
  })
  it('nota errada e pulo na música zeram a contagem', () => {
    const { j, toca } = juiz()
    for (let i = 0; i < 5; i++) toca(i)
    j.expire(5.5)
    expect(j.tally.cheias).toBe(0)
    toca(6)
    toca(7)
    expect(j.tally.cheias).toBe(2)
    j.vai(8)
    expect(j.tally.cheias).toBe(0)
  })
  it('acende na décima e apaga quando a sequência quebra', async () => {
    await estrada({ tally: { ...EMPTY_TALLY, combo: 30, cheias: FOGO - 1 } })
    expect(caixa.textContent).not.toContain('Pegando fogo!')
    await estrada({ tally: { ...EMPTY_TALLY, combo: 31, cheias: FOGO } })
    expect(caixa.textContent).toContain('Pegando fogo!')
    await estrada({ tally: { ...EMPTY_TALLY, combo: 32, cheias: 0 } })
    expect(caixa.textContent).not.toContain('Pegando fogo!')
  })
  it('parada ou com os efeitos desligados, não pega fogo', async () => {
    const tally = { ...EMPTY_TALLY, combo: 12, cheias: 12 }
    await estrada({ tally, playing: false })
    expect(caixa.textContent).not.toContain('Pegando fogo!')
    useStore.getState().set({ pista: { ...EMPTY.pista, efeitos: false } })
    await estrada({ tally })
    expect(caixa.textContent).not.toContain('Pegando fogo!')
  })
  it('acerto e erro chegam à pista sem quebrar em nenhum sentido', async () => {
    for (const sentido of ['vertical', 'horizontal'] as const) {
      useStore.getState().set({ pista: { sentido, acorde: 'nome', efeitos: true } })
      const s = hud()
      await mostra(<Estrada s={s} input={null} canGuide />)
      const manda = (i: number, o: Outcome | null) => act(async () => { s.outcome.emit(i, o); s.frame.emit(i, 0) })
      await manda(0, { v: 'otimo' })
      await manda(1, { v: 'erro', motivo: 'nota', soou: 'A' })
      await manda(-1, null)
    }
    expect(caixa.querySelector('canvas')).toBeTruthy()
  })
})
