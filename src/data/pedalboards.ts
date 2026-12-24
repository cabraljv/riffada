import type { Pedals, Pedal, AmpTone } from '../types/sound'

export type PedalboardId = 'ballad' | 'surf' | 'funk' | 'blues' | 'classicRock' | 'grunge' | 'stoner' | 'eighties' | 'hardRock' | 'solo' | 'psychedelic' | 'space'
export type Pedalboard = { id: PedalboardId; tone: AmpTone; pedals: Pedals }

/** Ready-made pedalboards: an amp plus pedals. The id is never saved: turn one knob and it is the person's own sound. */
export const PEDALBOARDS: Pedalboard[] = [
  { id: 'ballad', tone: 'clean', pedals: { compressor: 0.4, chorus: 0.45, reverb: 0.45 } },
  { id: 'surf', tone: 'clean', pedals: { tremolo: 0.55, reverb: 0.75 } },
  { id: 'funk', tone: 'clean', pedals: { compressor: 0.6, wah: 0.7 } },
  { id: 'blues', tone: 'clean', pedals: { drive: 0.5, reverb: 0.3 } },
  { id: 'classicRock', tone: 'crunch', pedals: { drive: 0.3, reverb: 0.2 } },
  { id: 'grunge', tone: 'crunch', pedals: { fuzz: 0.55, chorus: 0.4 } },
  { id: 'stoner', tone: 'crunch', pedals: { octave: 0.55, fuzz: 0.8 } },
  { id: 'eighties', tone: 'crunch', pedals: { compressor: 0.35, chorus: 0.6, echo: 0.35 } },
  { id: 'hardRock', tone: 'metal', pedals: { flanger: 0.45, reverb: 0.15 } },
  { id: 'solo', tone: 'metal', pedals: { drive: 0.3, echo: 0.4, reverb: 0.3 } },
  { id: 'psychedelic', tone: 'crunch', pedals: { phaser: 0.8, echo: 0.45, reverb: 0.3 } },
  { id: 'space', tone: 'clean', pedals: { compressor: 0.4, echo: 0.55, cathedral: 0.6 } },
]

/** In the order the sound goes through them. */
export const PEDALS: Pedal[] = [
  'compressor',
  'wah',
  'octave',
  'drive',
  'fuzz',
  'phaser',
  'flanger',
  'chorus',
  'tremolo',
  'echo',
  'reverb',
  'cathedral',
]

const samePedals = (a: Pedals, b: Pedals) => PEDALS.every((id) => a[id] === b[id])
/** The ready-made pedalboard that is exactly this sound, if there is one. */
export const pedalboardOf = (tone: AmpTone, pedals: Pedals = {}) => PEDALBOARDS.find((p) => p.tone === tone && samePedals(p.pedals, pedals))
