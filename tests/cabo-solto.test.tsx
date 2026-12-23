// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('../src/audio/engine', async (real) => {
  const { contexto } = await import('./aparelho')
  return { ...(await real<object>()), engine: new Proxy({}, { get: (_, k) => (k === 'ctx' ? contexto : k === 'start' ? () => contexto : k === 'now' || k === 'latency' ? 0 : k === 'aoVivo' ? false : () => {}) }) }
})
vi.mock('../src/audio/teoria-sons', () => ({ efeito: { acerto() {}, encaixe() {} } }))
vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))
vi.mock('../src/ui/afinador/Cabeca', () => ({ Cabeca: () => null }))

import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import { ChordStep } from '../src/ui/ChordStep'
import { InputSheet } from '../src/ui/InputPicker'
import { Tuner } from '../src/ui/Tuner'
import { aparelho } from './aparelho'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const caixa = document.createElement('div')
document.body.append(caixa)
let raiz: ReturnType<typeof createRoot>
const abre = (tela: React.ReactNode) => act(async () => raiz.render(tela))
const botao = (nome: string) => [...caixa.querySelectorAll('button')].find((b) => b.textContent?.includes(nome))
const clica = (nome: string) => act(async () => botao(nome)!.click())
const espera = (oQue: () => boolean) => act(async () => vi.waitFor(() => { if (!oQue()) throw new Error(caixa.textContent ?? '') }))
const tem = (t: string) => !!caixa.textContent?.includes(t)
const nada = { texto: 'Pular', faz() {} }

beforeEach(() => {
  aparelho.liga()
  useStore.getState().restore({ ...EMPTY, comecou: true })
  raiz = createRoot(caixa)
})
afterEach(() => act(async () => raiz.unmount()))

it('montar acorde: avisa e volta para onde dá para seguir sem ouvir', async () => {
  await abre(<ChordStep chord="Em" tips={[]} onDone={() => {}} />)
  while (botao('dedo')) await clica('dedo')
  await espera(() => tem('Toque só a 6ª corda'))
  await act(async () => aparelho.solta())
  expect(tem('desconectada')).toBe(true)
  expect(botao('Conferir tocando')).toBeTruthy()
})
it('montar acorde: ligado de novo, volta a ouvir e o aviso some', async () => {
  await abre(<ChordStep chord="Em" tips={[]} onDone={() => {}} />)
  while (botao('dedo')) await clica('dedo')
  await espera(() => tem('Toque só a 6ª corda'))
  await act(async () => aparelho.solta())
  aparelho.liga()
  await clica('Conferir tocando')
  expect(tem('Toque só a 6ª corda')).toBe(true)
  expect(tem('desconectada')).toBe(false)
})
it('afinador: avisa, e tentar de novo reabre', async () => {
  await abre(<Tuner pular={nada} fim={nada} />)
  await espera(() => !tem('Abrindo a entrada'))
  await act(async () => aparelho.solta())
  expect(tem('desconectada')).toBe(true)
  await clica('Tentar de novo')
  await espera(() => tem('Não achei nenhuma entrada'))
  aparelho.liga()
  await clica('Tentar de novo')
  await espera(() => !tem('Abrindo a entrada') && !tem('Não estou ouvindo'))
})
it('escolha da entrada: avisa em vez de pedir uma nota', async () => {
  await abre(<InputSheet onClose={() => {}} />)
  await espera(() => tem('Toque uma nota'))
  await act(async () => aparelho.solta())
  expect(tem('desconectada')).toBe(true)
})
