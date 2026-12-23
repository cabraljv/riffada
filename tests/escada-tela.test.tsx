// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const relogio = vi.hoisted(() => ({ now: 0 }))
vi.mock('../src/audio/engine', () => ({
  engine: new Proxy({}, { get: (_, k) => (k === 'now' ? relogio.now : k === 'latency' ? 0 : () => {}) }),
}))
vi.mock('../src/ui/hud/Estrada', () => ({ Estrada: () => null }))
vi.mock('../src/ui/Patch', () => ({ Picks: () => null }))

import { Transport } from '../src/audio/transport'
import { exercicio, type ExercicioEscada } from '../src/data/exercicios'
import { log } from '../src/log/log'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import { Escada } from '../src/ui/treino/Escada'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const vivos = new Set<Transport>()
const { play, stop } = Transport.prototype
vi.spyOn(Transport.prototype, 'play').mockImplementation(function (this: Transport, x) { vivos.add(this); play.call(this, x) })
vi.spyOn(Transport.prototype, 'stop').mockImplementation(function (this: Transport) { vivos.delete(this); stop.call(this) })

const caixa = document.createElement('div')
document.body.append(caixa)
let raiz: ReturnType<typeof createRoot>
const botao = (nome: string) => [...caixa.querySelectorAll('button')].find((b) => b.textContent?.includes(nome))
const clica = (nome: string) => act(async () => botao(nome)!.click())
const espaco = () => act(async () => void document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true })))

beforeEach(async () => {
  useStore.getState().restore({ ...EMPTY, comecou: true, avaliar: 'livre' })
  raiz = createRoot(caixa)
  await act(async () => raiz.render(<Escada e={exercicio('aranha') as ExercicioEscada} onSair={() => {}} />))
  await clica('Subir a escada')
})
afterEach(async () => {
  await act(async () => raiz.unmount())
  expect(vivos.size).toBe(0)
})

it('a barra de espaço pausa a volta e depois continua: nunca duas bandas', async () => {
  expect(vivos.size).toBe(1)
  await espaco()
  expect(vivos.size).toBe(0)
  expect(botao('Continuar a')).toBeTruthy()
  await espaco()
  expect(vivos.size).toBe(1)
  await espaco()
  const tipos = (await log.tudo()).map((e) => e.tipo)
  expect(tipos.filter((t) => t === 'fim').length).toBe(tipos.filter((t) => t === 'tentativa').length)
})
it('volta limpa sobe 5 e larga sozinha; encerrar guarda no histórico', async () => {
  const [t] = vivos
  await act(async () => t.o.onEnd())
  await clica('Saiu limpa')
  expect(caixa.querySelector('.rungs .now')?.textContent).toBe('80')
  expect(vivos.size).toBe(1)
  await clica('Encerrar e guardar')
  expect(useStore.getState().treinos.aranha).toMatchObject([{ v: 75, juiz: 'livre' }])
})
