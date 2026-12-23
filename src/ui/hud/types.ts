import type { Mode } from '../../tipos/modo'
import type { Ref } from 'react'
import type { Outcome, Tally } from '../../audio/judge'
import type { Chart } from '../../music/chart'
import type { Marks } from '../../three/fingers'
import type { GuitarHandle } from '../Guitar3D'


/** Aviso leve para o que muda a cada quadro, sem passar pelo React. */
export class Signal<T extends unknown[]> {
  private subs = new Set<(...a: T) => void>()
  last: T | null = null
  on(f: (...a: T) => void) {
    this.subs.add(f)
    if (this.last) f(...this.last)
    return () => void this.subs.delete(f)
  }
  emit(...a: T) {
    this.last = a
    this.subs.forEach((f) => f(...a))
  }
}

export type HudState = {
  chart: Chart
  playing: boolean
  count: number
  tally: Tally
  /** Ânimo do público, de 0 a 1. */
  crowd: number
  marks: Marks
  frets: [number, number]
  guitar: Ref<GuitarHandle>
  /** Posição em tempos e, na contagem de entrada, o ponto de onde a música vai largar. */
  frame: Signal<[number, number]>
  outcome: Signal<[number, Outcome | null]>
  /** Resposta de cada nota até aqui, para a linha do tempo. */
  respostas: (Outcome | undefined)[]
  /** Leva a música para um tempo. Tocando, larga dali com contagem; parada, é dali que ela começa. */
  vai: (tempo: number) => void
  c: {
    toggle: () => void
    speed: number
    step: (d: number) => void
    slowest: boolean
    fastest: boolean
    mode: Mode
    loop: boolean
    setLoop: (v: boolean) => void
    guide: boolean
    setGuide: (v: boolean) => void
    drums: boolean
    setDrums: (v: boolean) => void
    click: boolean
    setClick: (v: boolean) => void
  }
}

/** Notas em cheio seguidas para a pista pegar fogo. */
export const FOGO = 10
export const multiplier = (combo: number) => (combo >= 30 ? 4 : combo >= 20 ? 3 : combo >= 10 ? 2 : 1)
