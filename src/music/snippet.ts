import type { Tone } from '../types/sound'
import type { Drums } from './chart'

/*
 * Short clips to listen to, like the ones in theory: only the description lives here. What turns it into sound is
 * audio/theory-sounds.ts.
 */

export type Voice = 'piano' | Tone
export type Track = {
  name: string
  clip: number[][]
  /** Length of each group, in seconds. */
  step?: number
  /** Without a voice, it comes out in the tone the person chose. */
  voice?: Voice
  /** Name of each group, to show below. */
  names?: string[]
  /** Palm mute on everything except the groups with more than one note. */
  muted?: boolean
  drums?: Drums
  /** Seconds per beat of the drums. Without this, a group is a beat. */
  beatLength?: number
  loops?: boolean
}
/** Bass, guitar and drums under a chord progression. */
export type Band = { style?: Drums; tone?: Tone; beatLength?: number; beats?: number; loops?: boolean }
