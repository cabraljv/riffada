// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** O relógio do áudio anda junto com o relógio de mentira do Vitest. */
const som = vi.hoisted(() => ({ zero: 0 }))
vi.mock('../src/audio/engine', async (real) => ({
  ...(await real<object>()),
  engine: new Proxy({}, { get: (_, k) => (k === 'now' ? (Date.now() - som.zero) / 1000 : k === 'latency' ? 0 : () => {}), set: () => true }),
}))
vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))

import { mic } from '../src/audio/mic'
import { EXERCICIOS, type ExercicioEscada } from '../src/data/exercicios'
import { chordChart } from '../src/music/chart'
import { EMPTY } from '../src/state/progress'
import { getSave, useStore } from '../src/state/store'
import { Player } from '../src/ui/Player'
import { Cartas } from '../src/ui/treino/Cartas'
import { Escada } from '../src/ui/treino/Escada'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const chart = chordChart('Em|G|D|C', 'baixo4', { bpm: 75 })
const caixa = document.createElement('div')
document.body.append(caixa)
let raiz: ReturnType<typeof createRoot>
const mostra = (tela: React.ReactNode) => act(async () => raiz.render(tela))
const botao = (nome: string) => [...caixa.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent)!.includes(nome))
const clica = (nome: string) => act(async () => botao(nome)!.click())
const anda = (s: number) => act(async () => void vi.advanceTimersByTime(s * 1000))
const tocando = () => !!caixa.querySelector('.player.tocando')
const aviso = () => caixa.querySelector('.player-result[role=alert]')
const velocidade = () => caixa.querySelector('.stepper strong')!.textContent
const poe = (p: object = {}) => useStore.getState().restore({ ...EMPTY, comecou: true, ...p })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame'], now: 1e12 })
  som.zero = Date.now()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, { get: () => () => ({ addColorStop() {}, width: 10 }), set: () => true }) as never)
  raiz = createRoot(caixa)
})
afterEach(async () => {
  await act(async () => raiz.unmount())
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('entrada que não abre', () => {
  const nega = () => vi.spyOn(mic, 'listen').mockRejectedValue(new DOMException('', 'NotAllowedError'))

  it('a música não começa, o aviso fica na frente e a escolha não muda', async () => {
    nega()
    poe({ avaliar: 'mic' })
    await mostra(<Player chart={chart} onDone={() => {}} />)
    await clica('Tocar')
    expect([tocando(), getSave().avaliar]).toEqual([false, 'mic'])
    expect(aviso()!.textContent).toContain('bloqueou')
  })
  it('dá para bater no ritmo dali mesmo, com um clique', async () => {
    nega()
    poe({ avaliar: 'mic' })
    await mostra(<Player chart={chart} onDone={() => {}} />)
    await clica('Tocar')
    await act(async () => [...aviso()!.querySelectorAll('button')].find((b) => b.textContent === 'Bater no ritmo')!.click())
    expect([tocando(), aviso(), getSave().avaliar]).toEqual([true, null, 'toque'])
    expect(caixa.querySelector('.tap-pad')).toBeTruthy()
  })
  it('trocar quem avalia pelo seletor também tira o aviso', async () => {
    nega()
    poe({ avaliar: 'mic' })
    await mostra(<Player chart={chart} onDone={() => {}} />)
    await clica('Tocar')
    await act(async () => caixa.querySelectorAll<HTMLElement>('[role=radio]')[0].click())
    expect([getSave().avaliar, aviso()]).toEqual(['livre', null])
  })
  it('acesso liberado: tentar de novo toca, ouvindo', async () => {
    const abre = nega()
    poe({ avaliar: 'mic' })
    await mostra(<Player chart={chart} onDone={() => {}} />)
    await clica('Tocar')
    abre.mockResolvedValue(() => {})
    await clica('Tentar de novo')
    expect([tocando(), aviso(), getSave().avaliar]).toEqual([true, null, 'mic'])
  })
  it('na escada, para e explica, sem trocar quem avalia', async () => {
    nega()
    poe({ avaliar: 'mic' })
    await mostra(<Escada e={EXERCICIOS.find((e) => e.id === 'aranha') as ExercicioEscada} onSair={() => {}} />)
    await clica('Subir a escada')
    expect(caixa.querySelector('[role=alert]')!.textContent).toContain('bloqueou')
    expect(botao('Continuar a')).toBeTruthy()
    expect(getSave().avaliar).toBe('mic')
  })
})

describe('quem avalia', () => {
  const cartas = EXERCICIOS.find((e) => e.tipo === 'cartas')!
  const escolhido = (nome: string) => botao(nome)?.getAttribute('aria-checked')

  it('marcar as cartas ou a escada não desliga a avaliação das músicas', async () => {
    poe({ avaliar: 'mic' })
    await mostra(<Cartas e={cartas} variante="" foco={[]} onSair={() => {}} />)
    expect(escolhido('Ouvir minha guitarra')).toBe('true')
    await clica('Eu marco')
    expect([escolhido('Eu marco'), getSave().avaliar]).toEqual(['true', 'mic'])
    await mostra(<Escada e={EXERCICIOS.find((e) => e.id === 'aranha') as ExercicioEscada} onSair={() => {}} />)
    expect(escolhido('Eu marco')).toBe('true')
    await clica('Bater no ritmo')
    await mostra(<Player chart={chart} onDone={() => {}} />)
    expect(escolhido('Ouvir minha guitarra')).toBe('true')
  })
  it('sem escolha própria, o treino segue as músicas; com ela, não', async () => {
    poe({ avaliar: 'toque' })
    await mostra(<Escada e={EXERCICIOS.find((e) => e.id === 'aranha') as ExercicioEscada} onSair={() => {}} />)
    expect(escolhido('Bater no ritmo')).toBe('true')
    await clica('Ouvir minha guitarra')
    await mostra(<Player chart={chart} onDone={() => {}} />)
    await clica('Só tocar')
    await mostra(<Escada e={EXERCICIOS.find((e) => e.id === 'aranha') as ExercicioEscada} onSair={() => {}} />)
    expect(escolhido('Ouvir minha guitarra')).toBe('true')
  })
})

describe('treinar só o trecho', () => {
  const erraTudoMenosUma = async () => {
    await clica('Tocar')
    // A 90%, um tempo dura 0,89 s; a contagem é de um compasso.
    await anda(0.12 + 4 * (60 / 75 / 0.9))
    await act(async () => void caixa.querySelector('.tap-pad')!.dispatchEvent(new Event('pointerdown', { bubbles: true })))
    await anda(25)
  }
  it('voltando para a música inteira, a velocidade é a de antes', async () => {
    poe({ avaliar: 'toque' })
    await mostra(<Player chart={chart} onDone={() => {}} />)
    await clica('Mais rápido')
    expect(velocidade()).toBe('90%')
    await erraTudoMenosUma()
    await clica('Treinar os compassos')
    expect(velocidade()).toBe('60%')
    await clica('Voltar para a música inteira')
    expect(velocidade()).toBe('90%')
  })
  it('trocar de música no meio do trecho também devolve a velocidade', async () => {
    poe({ avaliar: 'toque' })
    await mostra(<Player chart={chart} onDone={() => {}} />)
    await clica('Mais rápido')
    await erraTudoMenosUma()
    await clica('Treinar os compassos')
    await mostra(<Player chart={chordChart('Am|C', 'baixo4', { bpm: 75 })} onDone={() => {}} />)
    expect(velocidade()).toBe('90%')
  })
})
