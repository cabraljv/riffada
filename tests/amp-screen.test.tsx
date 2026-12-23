// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PEDALBOARDS } from '../src/data/pedalboards'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import type { MonitorSettings } from '../src/types/sound'
import { Amp, AmpButton } from '../src/ui/Amp'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
let root: Root
let box: HTMLElement
/** Como estava guardado antes de os pedais existirem. */
const OLD_ADDRESS: MonitorSettings = { on: true, tone: 'crunch', volume: 0.8 }
const button = (text: string) => [...box.querySelectorAll('button')].find((b) => b.textContent!.startsWith(text))!
const click = (text: string) => act(() => button(text).click())
const monitor = () => useStore.getState().monitor

beforeEach(() => {
  useStore.getState().restore({ ...EMPTY, started: true, cable: true, input: { id: 'cube', name: 'Cube Baby' }, monitor: OLD_ADDRESS })
  box = document.body.appendChild(document.createElement('div'))
  root = createRoot(box)
  act(() => root.render(<><AmpButton /><Amp pedalboard /></>))
})
afterEach(() => {
  act(() => root.unmount())
  box.remove()
})

describe('pedaleira na tela', () => {
  it('escolher uma pronta liga o amplificador e os pedais dela, sem mexer no volume', () => {
    click('Surf')
    const surf = PEDALBOARDS.find((p) => p.name === 'Surf')!
    expect(monitor()).toEqual({ on: true, volume: 0.8, tone: surf.tone, pedals: surf.pedals })
    expect(button('Surf').getAttribute('aria-pressed')).toBe('true')
    expect(button('Tremolo').getAttribute('aria-pressed')).toBe('true')
    expect(box.textContent).toContain('Fone: Surf')
  })
  it('pisar liga e desliga um pedal, e o botão do som conta quantos', () => {
    click('Chorus')
    expect(monitor().pedals).toEqual({ chorus: 0.5 })
    expect(box.textContent).toContain('+ 1 pedal')
    click('Fuzz')
    expect(box.textContent).toContain('+ 2 pedais')
    click('Chorus')
    expect(monitor().pedals).toEqual({ fuzz: 0.5 })
    click('Desligar todos')
    expect(monitor().pedals).toEqual({})
  })
  it('trocar o amplificador mantém os pedais', () => {
    click('Eco')
    click('Metal')
    expect(monitor()).toMatchObject({ tone: 'metal', pedals: { echo: 0.5 } })
  })
})
