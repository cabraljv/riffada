export type Tone = 'clean' | 'crunch' | 'metal'
/** Tone of the sound in the headphones. `auto` follows the song, `direct` is the guitar without an amp. */
export type AmpTone = 'auto' | Tone | 'direct'
export type Pedal = 'compressor' | 'wah' | 'octave' | 'drive' | 'fuzz' | 'phaser' | 'flanger' | 'chorus' | 'tremolo' | 'echo' | 'reverb' | 'cathedral'
/** Pedals turned on and how much of each, from 0 to 1. One that is not here is off. */
export type Pedals = Partial<Record<Pedal, number>>
/** `pedals` is missing for whoever stored this setting before they existed. */
export type MonitorSettings = { on: boolean; tone: AmpTone; volume: number; pedals?: Pedals }
export type AudioInput = { id: string; name: string }
/** Volume of each sound while playing a song: 1 is normal. */
export type Volumes = { recording: number; guide: number; drums: number; click: number }
