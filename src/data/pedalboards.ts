import type { Pedals, Pedal, AmpTone } from '../types/sound'

export type Pedalboard = { name: string; about: string; tone: AmpTone; pedals: Pedals }

/** Pedaleiras prontas: amplificador mais pedais. Não têm id guardado: mexeu em um botão, já é o som da pessoa. */
export const PEDALBOARDS: Pedalboard[] = [
  { name: 'Balada', about: 'Dedilhado que brilha e fica no ar.', tone: 'clean', pedals: { compressor: 0.4, chorus: 0.45, reverb: 0.45 } },
  { name: 'Surf', about: 'Som limpo que treme, molhado de reverb.', tone: 'clean', pedals: { tremolo: 0.55, reverb: 0.75 } },
  { name: 'Funk', about: 'O wah abre com a força da mão. Toque curto e abafado.', tone: 'clean', pedals: { compressor: 0.6, wah: 0.7 } },
  { name: 'Blues', about: 'Limpo quando a mão é leve, sujo quando pesa.', tone: 'clean', pedals: { drive: 0.5, reverb: 0.3 } },
  { name: 'Rock clássico', about: 'Base firme com um empurrão no médio.', tone: 'crunch', pedals: { drive: 0.3, reverb: 0.2 } },
  { name: 'Grunge', about: 'Parede de fuzz com um chorus torto.', tone: 'crunch', pedals: { fuzz: 0.55, chorus: 0.4 } },
  { name: 'Stoner', about: 'Fuzz com uma oitava abaixo. Riff de uma nota por vez.', tone: 'crunch', pedals: { octave: 0.55, fuzz: 0.8 } },
  { name: 'Anos 80', about: 'Chorus largo e eco: base de estádio.', tone: 'crunch', pedals: { compressor: 0.35, chorus: 0.6, echo: 0.35 } },
  { name: 'Hard rock', about: 'Distorção que gira como um avião passando.', tone: 'metal', pedals: { flanger: 0.45, reverb: 0.15 } },
  { name: 'Solo', about: 'Nota que não acaba, com eco atrás.', tone: 'metal', pedals: { drive: 0.3, echo: 0.4, reverb: 0.3 } },
  { name: 'Psicodélica', about: 'Tudo roda devagar em volta do acorde.', tone: 'crunch', pedals: { phaser: 0.8, echo: 0.45, reverb: 0.3 } },
  { name: 'Espacial', about: 'Poucas notas, muito espaço entre elas.', tone: 'clean', pedals: { compressor: 0.4, echo: 0.55, cathedral: 0.6 } },
]

/** Na ordem em que o som passa. */
export const PEDALS: { id: Pedal; name: string; about: string }[] = [
  { id: 'compressor', name: 'Compressor', about: 'Nivela a palhetada e segura a nota' },
  { id: 'wah', name: 'Auto-wah', about: 'Abre e fecha com a força da mão' },
  { id: 'octave', name: 'Oitavador', about: 'Soma uma oitava abaixo, uma nota por vez' },
  { id: 'drive', name: 'Overdrive', about: 'Suja o médio e empurra o amplificador' },
  { id: 'fuzz', name: 'Fuzz', about: 'Distorção rasgada, dos anos 60' },
  { id: 'phaser', name: 'Phaser', about: 'O som gira devagar' },
  { id: 'flanger', name: 'Flanger', about: 'Efeito de avião passando' },
  { id: 'chorus', name: 'Chorus', about: 'Parece mais de uma guitarra' },
  { id: 'tremolo', name: 'Tremolo', about: 'O volume treme' },
  { id: 'echo', name: 'Eco', about: 'Repete o que você tocou' },
  { id: 'reverb', name: 'Reverb', about: 'Som de sala' },
  { id: 'cathedral', name: 'Catedral', about: 'Reverb enorme, que demora a sumir' },
]

const samePedals = (a: Pedals, b: Pedals) => PEDALS.every(({ id }) => a[id] === b[id])
/** A pedaleira pronta que é exatamente este som, se houver. */
export const pedalboardOf = (tone: AmpTone, pedals: Pedals = {}) => PEDALBOARDS.find((p) => p.tone === tone && samePedals(p.pedals, pedals))
