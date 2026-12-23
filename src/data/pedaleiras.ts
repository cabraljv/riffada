import type { Pedais, Pedal, Timbre } from '../tipos/som'

export type Pedaleira = { nome: string; sobre: string; timbre: Timbre; pedais: Pedais }

/** Pedaleiras prontas: amplificador mais pedais. Não têm id guardado: mexeu em um botão, já é o som da pessoa. */
export const PEDALEIRAS: Pedaleira[] = [
  { nome: 'Balada', sobre: 'Dedilhado que brilha e fica no ar.', timbre: 'limpo', pedais: { compressor: 0.4, chorus: 0.45, reverb: 0.45 } },
  { nome: 'Surf', sobre: 'Som limpo que treme, molhado de reverb.', timbre: 'limpo', pedais: { tremolo: 0.55, reverb: 0.75 } },
  { nome: 'Funk', sobre: 'O wah abre com a força da mão. Toque curto e abafado.', timbre: 'limpo', pedais: { compressor: 0.6, wah: 0.7 } },
  { nome: 'Blues', sobre: 'Limpo quando a mão é leve, sujo quando pesa.', timbre: 'limpo', pedais: { drive: 0.5, reverb: 0.3 } },
  { nome: 'Rock clássico', sobre: 'Base firme com um empurrão no médio.', timbre: 'crunch', pedais: { drive: 0.3, reverb: 0.2 } },
  { nome: 'Grunge', sobre: 'Parede de fuzz com um chorus torto.', timbre: 'crunch', pedais: { fuzz: 0.55, chorus: 0.4 } },
  { nome: 'Stoner', sobre: 'Fuzz com uma oitava abaixo. Riff de uma nota por vez.', timbre: 'crunch', pedais: { oitava: 0.55, fuzz: 0.8 } },
  { nome: 'Anos 80', sobre: 'Chorus largo e eco: base de estádio.', timbre: 'crunch', pedais: { compressor: 0.35, chorus: 0.6, eco: 0.35 } },
  { nome: 'Hard rock', sobre: 'Distorção que gira como um avião passando.', timbre: 'metal', pedais: { flanger: 0.45, reverb: 0.15 } },
  { nome: 'Solo', sobre: 'Nota que não acaba, com eco atrás.', timbre: 'metal', pedais: { drive: 0.3, eco: 0.4, reverb: 0.3 } },
  { nome: 'Psicodélica', sobre: 'Tudo roda devagar em volta do acorde.', timbre: 'crunch', pedais: { phaser: 0.8, eco: 0.45, reverb: 0.3 } },
  { nome: 'Espacial', sobre: 'Poucas notas, muito espaço entre elas.', timbre: 'limpo', pedais: { compressor: 0.4, eco: 0.55, catedral: 0.6 } },
]

/** Na ordem em que o som passa. */
export const PEDAIS: { id: Pedal; nome: string; sobre: string }[] = [
  { id: 'compressor', nome: 'Compressor', sobre: 'Nivela a palhetada e segura a nota' },
  { id: 'wah', nome: 'Auto-wah', sobre: 'Abre e fecha com a força da mão' },
  { id: 'oitava', nome: 'Oitavador', sobre: 'Soma uma oitava abaixo, uma nota por vez' },
  { id: 'drive', nome: 'Overdrive', sobre: 'Suja o médio e empurra o amplificador' },
  { id: 'fuzz', nome: 'Fuzz', sobre: 'Distorção rasgada, dos anos 60' },
  { id: 'phaser', nome: 'Phaser', sobre: 'O som gira devagar' },
  { id: 'flanger', nome: 'Flanger', sobre: 'Efeito de avião passando' },
  { id: 'chorus', nome: 'Chorus', sobre: 'Parece mais de uma guitarra' },
  { id: 'tremolo', nome: 'Tremolo', sobre: 'O volume treme' },
  { id: 'eco', nome: 'Eco', sobre: 'Repete o que você tocou' },
  { id: 'reverb', nome: 'Reverb', sobre: 'Som de sala' },
  { id: 'catedral', nome: 'Catedral', sobre: 'Reverb enorme, que demora a sumir' },
]

const iguais = (a: Pedais, b: Pedais) => PEDAIS.every(({ id }) => a[id] === b[id])
/** A pedaleira pronta que é exatamente este som, se houver. */
export const pedaleiraDe = (timbre: Timbre, pedais: Pedais = {}) => PEDALEIRAS.find((p) => p.timbre === timbre && iguais(p.pedais, pedais))
