export type Tone = 'limpo' | 'crunch' | 'metal'
/** Timbre do som no fone. `auto` segue a música, `direto` é a guitarra sem amplificador. */
export type Timbre = 'auto' | Tone | 'direto'
export type Pedal = 'compressor' | 'wah' | 'oitava' | 'drive' | 'fuzz' | 'phaser' | 'flanger' | 'chorus' | 'tremolo' | 'eco' | 'reverb' | 'catedral'
/** Pedais ligados e quanto de cada um, de 0 a 1. Quem não está aqui está desligado. */
export type Pedais = Partial<Record<Pedal, number>>
/** `pedais` falta em quem guardou o ajuste antes de eles existirem. */
export type Ajuste = { ligado: boolean; timbre: Timbre; volume: number; pedais?: Pedais }
export type AudioInput = { id: string; nome: string }
/** Volume de cada som na hora de tocar uma música: 1 é o normal. */
export type Volumes = { gravacao: number; guia: number; bateria: number; clique: number }
