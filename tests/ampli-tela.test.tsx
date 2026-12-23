// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PEDALEIRAS } from '../src/data/pedaleiras'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import type { Ajuste } from '../src/tipos/som'
import { Ampli, BotaoAmpli } from '../src/ui/Ampli'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
let root: Root
let caixa: HTMLElement
/** Como estava guardado antes de os pedais existirem. */
const ANTIGO: Ajuste = { ligado: true, timbre: 'crunch', volume: 0.8 }
const botao = (texto: string) => [...caixa.querySelectorAll('button')].find((b) => b.textContent!.startsWith(texto))!
const clica = (texto: string) => act(() => botao(texto).click())
const retorno = () => useStore.getState().retorno

beforeEach(() => {
  useStore.getState().restore({ ...EMPTY, comecou: true, cabo: true, entrada: { id: 'cube', nome: 'Cube Baby' }, retorno: ANTIGO })
  caixa = document.body.appendChild(document.createElement('div'))
  root = createRoot(caixa)
  act(() => root.render(<><BotaoAmpli /><Ampli pedaleira /></>))
})
afterEach(() => {
  act(() => root.unmount())
  caixa.remove()
})

describe('pedaleira na tela', () => {
  it('escolher uma pronta liga o amplificador e os pedais dela, sem mexer no volume', () => {
    clica('Surf')
    const surf = PEDALEIRAS.find((p) => p.nome === 'Surf')!
    expect(retorno()).toEqual({ ligado: true, volume: 0.8, timbre: surf.timbre, pedais: surf.pedais })
    expect(botao('Surf').getAttribute('aria-pressed')).toBe('true')
    expect(botao('Tremolo').getAttribute('aria-pressed')).toBe('true')
    expect(caixa.textContent).toContain('Fone: Surf')
  })
  it('pisar liga e desliga um pedal, e o botão do som conta quantos', () => {
    clica('Chorus')
    expect(retorno().pedais).toEqual({ chorus: 0.5 })
    expect(caixa.textContent).toContain('+ 1 pedal')
    clica('Fuzz')
    expect(caixa.textContent).toContain('+ 2 pedais')
    clica('Chorus')
    expect(retorno().pedais).toEqual({ fuzz: 0.5 })
    clica('Desligar todos')
    expect(retorno().pedais).toEqual({})
  })
  it('trocar o amplificador mantém os pedais', () => {
    clica('Eco')
    clica('Metal')
    expect(retorno()).toMatchObject({ timbre: 'metal', pedais: { eco: 0.5 } })
  })
})
