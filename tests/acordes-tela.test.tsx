// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('../src/audio/engine', async (real) => ({ ...(await real<object>()), engine: new Proxy({}, { get: (_, k) => (k === 'now' || k === 'latency' ? 0 : () => {}) }) }))
vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))
vi.mock('../src/ui/Acerto', () => ({ Acerto: () => null, useAcerto: () => ({ festa: { n: 0 }, acertou: () => 0, quebrou: () => {} }) }))
vi.mock('../src/ui/OuveAcorde', () => ({ OuveAcorde: ({ onSoou }: { onSoou: (limpo: boolean, valeu: boolean) => void }) => <><button onClick={() => onSoou(true, true)}>LIMPO</button><button onClick={() => onSoou(false, true)}>FALHOU</button></> }))

import { LIBRARY, proximoAcorde } from '../src/music/chords'
import { Chords } from '../src/pages/Chords'
import { useRoute } from '../src/router'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const caixa = document.createElement('div')
document.body.append(caixa)
let raiz: ReturnType<typeof createRoot>
const Tela = () => <Chords name={useRoute()[1]} />
const clica = (nome: string) => act(async () => [...caixa.querySelectorAll('button')].find((b) => b.textContent === nome)!.click())
const espera = (ms: number) => act(async () => void vi.advanceTimersByTime(ms))
const naTela = () => caixa.querySelector('.chord-info h2')!.textContent

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  useStore.getState().restore({ ...EMPTY, comecou: true, avaliar: 'mic' })
  location.hash = '#/acordes/Em'
  dispatchEvent(new Event('hashchange'))
  raiz = createRoot(caixa)
  await act(async () => raiz.render(<Tela />))
})
afterEach(async () => {
  await act(async () => raiz.unmount())
  vi.useRealTimers()
})
/** O happy-dom não avisa a troca de endereço sozinho em todo caso. */
const chega = () => act(async () => void dispatchEvent(new Event('hashchange')))

it('acorde limpo comemora e dá lugar ao próximo da lista', async () => {
  await clica('LIMPO')
  await espera(600)
  await chega()
  expect(naTela()).toBe('Em')
  await espera(700)
  await chega()
  expect(naTela()).toBe('E')
})
it('com uma corda falhando fica no mesmo', async () => {
  await clica('FALHOU')
  await espera(3000)
  await chega()
  expect(naTela()).toBe('Em')
})
it('desligado, repete o mesmo acorde; desligar também cancela a troca que já vinha', async () => {
  await clica('LIMPO')
  await act(async () => caixa.querySelector<HTMLInputElement>('.switch input')!.click())
  await espera(3000)
  await chega()
  expect(naTela()).toBe('Em')
  await clica('LIMPO')
  await espera(3000)
  await chega()
  expect(naTela()).toBe('Em')
})
it('o próximo dá a volta, e um acorde fora da lista leva ao primeiro', () => {
  const todos = LIBRARY.flatMap((g) => g.acordes)
  expect(proximoAcorde(todos[todos.length - 1])).toBe(todos[0])
  expect(proximoAcorde('F#m7b5')).toBe(todos[0])
  expect(new Set(todos).size).toBe(todos.length)
})
