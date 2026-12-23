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
/** How it was saved before the pedals existed. */
const BEFORE_PEDALS: MonitorSettings = { on: true, tone: 'crunch', volume: 0.8 }
const button = (text: string) => [...box.querySelectorAll('button')].find((b) => b.textContent!.startsWith(text))!
const click = (text: string) => act(() => button(text).click())
const monitor = () => useStore.getState().monitor

beforeEach(() => {
  useStore.getState().restore({ ...EMPTY, started: true, cable: true, input: { id: 'cube', name: 'Cube Baby' }, monitor: BEFORE_PEDALS })
  box = document.body.appendChild(document.createElement('div'))
  root = createRoot(box)
  act(() => root.render(<><AmpButton /><Amp pedalboard /></>))
})
afterEach(() => {
  act(() => root.unmount())
  box.remove()
})

describe('pedalboard on the screen', () => {
  it('choosing a ready-made one turns on its amp and pedals, without touching the volume', () => {
    click('Surf')
    const surf = PEDALBOARDS.find((p) => p.id === 'surf')!
    expect(monitor()).toEqual({ on: true, volume: 0.8, tone: surf.tone, pedals: surf.pedals })
    expect(button('Surf').getAttribute('aria-pressed')).toBe('true')
    expect(button('Tremolo').getAttribute('aria-pressed')).toBe('true')
    expect(box.textContent).toContain('Headphones: Surf')
  })
  it('stomping turns a pedal on and off, and the sound button counts how many', () => {
    click('Chorus')
    expect(monitor().pedals).toEqual({ chorus: 0.5 })
    expect(box.textContent).toContain('+ 1 pedal')
    expect(box.textContent).not.toContain('+ 1 pedals')
    click('Fuzz')
    expect(box.textContent).toContain('+ 2 pedals')
    click('Chorus')
    expect(monitor().pedals).toEqual({ fuzz: 0.5 })
    click('Turn off all pedals')
    expect(monitor().pedals).toEqual({})
  })
  it('changing the amp keeps the pedals', () => {
    click('Echo')
    click('Metal')
    expect(monitor()).toMatchObject({ tone: 'metal', pedals: { echo: 0.5 } })
  })
})
