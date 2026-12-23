export type Tone = 'clean' | 'crunch' | 'metal'
/** Timbre do som no fone. `auto` segue a música, `direto` é a guitarra sem amplificador. */
export type AmpTone = 'auto' | Tone | 'direct'
export type Pedal = 'compressor' | 'wah' | 'octave' | 'drive' | 'fuzz' | 'phaser' | 'flanger' | 'chorus' | 'tremolo' | 'echo' | 'reverb' | 'cathedral'
/** Pedais ligados e quanto de cada um, de 0 a 1. Quem não está aqui está desligado. */
export type Pedals = Partial<Record<Pedal, number>>
/** `pedais` falta em quem guardou o ajuste antes de eles existirem. */
export type MonitorSettings = { on: boolean; tone: AmpTone; volume: number; pedals?: Pedals }
export type AudioInput = { id: string; name: string }
/** Volume de cada som na hora de tocar uma música: 1 é o normal. */
export type Volumes = { recording: number; guide: number; drums: number; click: number }
