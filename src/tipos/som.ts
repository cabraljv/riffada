export type Tone = 'limpo' | 'crunch' | 'metal'
/** Timbre do som no fone. `auto` segue a música, `direto` é a guitarra sem amplificador. */
export type Timbre = 'auto' | Tone | 'direto'
export type Ajuste = { ligado: boolean; timbre: Timbre; volume: number }
export type AudioInput = { id: string; nome: string }
