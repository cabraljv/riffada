// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const som = vi.hoisted(() => ({ mistura: [] as unknown[] }))
vi.mock('../src/audio/engine', async (real) => ({
  ...(await real<object>()),
  engine: new Proxy({}, { get: (_, k) => (k === 'now' || k === 'latency' ? 0 : k === 'mistura' ? (v: unknown) => void som.mistura.push(v) : () => {}) }),
}))
vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))

import { chordChart } from '../src/music/chart'
import { EMPTY } from '../src/state/progress'
import { getSave, useStore } from '../src/state/store'
import { Player } from '../src/ui/Player'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const chart = chordChart('Em|G', 'baixo4', { bpm: 60 })
const caixa = document.createElement('div')
document.body.append(caixa)
let raiz: ReturnType<typeof createRoot>
const clica = (q: string) => act(async () => caixa.querySelector<HTMLElement>(q)!.click())
const nomes = () => [...caixa.querySelectorAll('.volumes-painel label > span')].map((x) => x.textContent)
const arrasta = (i: number, v: string) => act(async () => {
  const x = caixa.querySelectorAll<HTMLInputElement>('.volumes-painel input')[i]
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(x, v)
  x.dispatchEvent(new Event('input', { bubbles: true }))
})

beforeEach(() => {
  som.mistura = []
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, { get: () => () => ({ addColorStop() {}, width: 10 }), set: () => true }) as never)
  useStore.getState().restore({ ...EMPTY, comecou: true, avaliar: 'livre' })
  raiz = createRoot(caixa)
})
afterEach(async () => {
  await act(async () => raiz.unmount())
  vi.restoreAllMocks()
})

it('cada som tem o seu volume, que muda tocando e volta ao normal quando a música para', async () => {
  await act(async () => raiz.render(<Player chart={chart} gravacao={{ on: true, set() {} }} onDone={() => {}} />))
  await clica('[aria-label=Volumes]')
  expect(nomes()).toEqual(['Gravação', 'Guitarra-guia', 'Bateria', 'Metrônomo não está tocando'])
  await arrasta(1, '0.2')
  expect(getSave().volumes).toEqual({ gravacao: 1, guia: 0.2, bateria: 1, clique: 1 })
  // Parada, a guia baixa não pode calar as lições nem o afinador.
  expect(som.mistura.every((v) => v === undefined)).toBe(true)
  await clica('.play')
  expect(som.mistura.at(-1)).toMatchObject({ guia: 0.2 })
  await arrasta(0, '1.5')
  expect(som.mistura.at(-1)).toMatchObject({ gravacao: 1.5, guia: 0.2 })
  await clica('.play')
  expect(som.mistura.at(-1)).toBeUndefined()
})
it('sem gravação na música, o volume dela não aparece', async () => {
  await act(async () => raiz.render(<Player chart={chart} onDone={() => {}} />))
  await clica('[aria-label=Volumes]')
  expect(nomes()).not.toContain('Gravação')
  await act(async () => void document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })))
  expect(caixa.querySelector('.volumes-painel')).toBeNull()
})
