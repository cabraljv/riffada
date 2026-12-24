import type { Mode } from '../../types/mode'
import type { Ref } from 'react'
import type { Outcome, Tally } from '../../audio/judge'
import type { Chart } from '../../music/chart'
import type { Marks } from '../../three/fingers'
import type { Signal } from '../../play/signal'
import type { GuitarHandle } from '../Guitar3D'

export type HudState = {
  chart: Chart
  playing: boolean
  count: number
  /** The recording is on its way or being stretched to the chosen speed. */
  preparing: boolean
  tally: Tally
  /** Mood of the crowd, from 0 to 1. */
  crowd: number
  marks: Marks
  frets: [number, number]
  guitar: Ref<GuitarHandle>
  /** Position in beats and, during the count-in, the point the song will start from. */
  frame: Signal<[number, number]>
  outcome: Signal<[number, Outcome | null]>
  /** The outcome of each note so far, for the timeline. */
  answers: (Outcome | undefined)[]
  /** Takes the song to a beat. While playing, it starts again from there with a count-in; stopped, that is where it will start. */
  seek: (beat: number) => void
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

/** How many notes dead on in a row set the highway on fire. */
export const FIRE_STREAK = 10
export const multiplier = (combo: number) => (combo >= 30 ? 4 : combo >= 20 ? 3 : combo >= 10 ? 2 : 1)
