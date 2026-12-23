import { chordChart, bluesShuffle, riff, type Chart } from '../music/chart'
import type { Measure } from '../music/history'
import type { IconName } from '../types/icon'

export type Group = 'chords' | 'picking' | 'neck' | 'riffs'
export const GROUPS: { id: Group; name: string }[] = [
  { id: 'chords', name: 'Acordes' },
  { id: 'picking', name: 'Mão da palheta' },
  { id: 'neck', name: 'Dedos e braço' },
  { id: 'riffs', name: 'Riffs' },
]

export type Variant = { id: string; name: string; chords?: string[]; chart?: Chart }
type Base = {
  id: string
  name: string
  summary: string
  tip: string
  icon: IconName
  group: Group
  minutes: number
  measure: Measure
  /** Lição que ensina isto. O app só sugere depois dela, mas dá para treinar antes. */
  after?: string
  /** Cada variante tem o próprio histórico. */
  variants?: Variant[]
}
export type LadderExercise = Base & { type: 'ladder'; chart?: Chart; label?: string; hear: number }
export type Exercise = LadderExercise | (Base & { type: 'cards' | 'changes' | 'notes' | 'band' })

/** O bpm do chart é sempre a meta: a tela de tocar mostra quanto dela você já alcançou. */
const ladder = (e: Omit<LadderExercise, 'type' | 'measure' | 'minutes'> & { start: number; goal: number }): LadderExercise => {
  const { start, goal, ...rest } = e
  const at = (c: Chart): Chart => ({ ...c, bpm: goal })
  return {
    ...rest, type: 'ladder', minutes: 3, measure: { unit: 'bpm', start, goal },
    ...(rest.chart ? { chart: at(rest.chart) } : {}),
    ...(rest.variants ? { variants: rest.variants.map((v) => (v.chart ? { ...v, chart: at(v.chart) } : v)) } : {}),
  }
}

/** Os cinco desenhos da pentatônica de Lá menor: posição da mão e duas casas por corda, da 6ª à 1ª. */
const BOX_SHAPES: { pos: number; frets: [number, number][] }[] = [
  { pos: 5, frets: [[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]] },
  { pos: 7, frets: [[8, 10], [7, 10], [7, 10], [7, 9], [8, 10], [8, 10]] },
  { pos: 9, frets: [[10, 12], [10, 12], [10, 12], [9, 12], [10, 13], [10, 12]] },
  { pos: 12, frets: [[12, 15], [12, 15], [12, 14], [12, 14], [13, 15], [12, 15]] },
  { pos: 2, frets: [[3, 5], [3, 5], [2, 5], [2, 5], [3, 5], [3, 5]] },
]
function boxChart({ pos, frets }: (typeof BOX_SHAPES)[number]): Chart {
  const up = frets.flatMap((c, i) => c.map((f) => `${6 - i}:${f}`))
  // Sobe e desce sem repetir a nota do topo; a última descansa até fechar o compasso.
  const down = [...up].reverse().slice(1)
  return riff([...up, ...down.slice(0, -1), `${down[down.length - 1]}*1`].join(' '), { bpm: 100, pos, tone: 'crunch', drums: 'slow' })
}

const loop = (seq: string, strum: 'down4' | 'whole' = 'down4') => chordChart(seq.split(' ').join('|'), strum, { bpm: 120 })
const progression = (seq: string): Variant => ({ id: seq.replaceAll(' ', '-'), name: seq, chords: [...new Set(seq.split(' '))], chart: loop(seq) })

export const EXERCISES: Exercise[] = [
  {
    id: 'cards', type: 'cards', group: 'chords', name: 'Cartas de acorde', icon: 'tape', minutes: 2,
    summary: 'Toque o acorde da carta e ela vira', tip: 'Monte o desenho no ar, antes de encostar nas cordas. Os acordes lentos voltam mais vezes.',
    measure: { unit: 'min', start: 10, goal: 30 },
    variants: [{ id: 'shape', name: 'Com o desenho' }, { id: 'memory', name: 'De memória' }],
  },
  {
    id: 'changes', type: 'changes', group: 'chords', name: 'Troca de acordes', icon: 'hourglass', minutes: 2,
    summary: 'Dois acordes, um minuto', tip: 'Solte a pressão, mova os dedos juntos e pouse. Limpo primeiro, rápido depois.',
    measure: { unit: 'min', start: 15, goal: 60 },
  },
  ladder({
    id: 'chords-in-time', group: 'chords', name: 'Acordes no tempo', icon: 'metronome', start: 60, goal: 120, hear: 160, label: 'Sequência',
    summary: 'Um acorde por compasso, sem parar', tip: 'A mão direita nunca espera a esquerda. Se atrasar, solte as cordas e siga.',
    variants: ['Em E Em E', 'E Am E Am', 'A D E A', 'Em G D C', 'G C D G', 'Am C D Em', 'Am F C G', 'Bm G D A'].map(progression),
  }),
  ladder({
    id: 'classic-strum', group: 'picking', name: 'Batida clássica', icon: 'pick', start: 60, goal: 120, hear: 160, after: 'classic-strum',
    summary: 'Baixo, baixo, cima, cima, baixo, cima', tip: 'O braço balança o tempo todo, mesmo quando a palheta passa sem tocar.',
    chart: chordChart('Em|Em|Em|Em', 'classic', { bpm: 120 }),
  }),
  ladder({
    id: 'alternate', group: 'picking', name: 'Palhetada alternada', icon: 'bolt', start: 50, goal: 110, hear: 120, after: 'downstrokes',
    summary: 'Quatro notas por batida, baixo e cima', tip: 'Movimento curto, do pulso. Se o antebraço endurecer, desça 10 bpm.',
    chart: riff('5:5 5:7 5:8 5:7 5:5 5:7 5:8 5:7 4:5 4:7 4:8 4:7 4:5 4:7 4:8 4:7'.replace(/\S+/g, '$&*0.25'), { bpm: 110, repeat: 2, pos: 5, drums: 'rock', tone: 'crunch' }),
  }),
  ladder({
    id: 'gallop', group: 'picking', name: 'Galope', icon: 'skull', start: 60, goal: 120, hear: 130, after: 'gallop',
    summary: 'Tá, tá-tá, a cavalgada do metal', tip: 'Abafe com a lateral da mão perto da ponte. A primeira nota de cada grupo é a mais forte.',
    chart: riff('6:0. 6:0.*0.25 6:0.*0.25 6:0. 6:0.*0.25 6:0.*0.25 6:3. 6:3.*0.25 6:3.*0.25 6:2. 6:2.*0.25 6:2.*0.25', { bpm: 130, repeat: 2, pos: 2, drums: 'metal' }),
  }),
  ladder({
    id: 'punk', group: 'picking', name: 'Power chords em marcha', icon: 'amp', start: 70, goal: 160, hear: 170, after: 'movable-power',
    summary: 'Oito para baixo, mudando de casa', tip: 'Alivie a pressão para deslizar, mas não tire os dedos das cordas.',
    chart: chordChart('G5|C5|A5|G5', 'down8', { bpm: 160, drums: 'punk', tone: 'metal' }),
  }),
  ladder({
    id: 'accents', group: 'picking', name: 'Acentos no abafado', icon: 'pedal', start: 60, goal: 130, hear: 140, after: 'accent-riff',
    summary: 'Três, três, dois: abre um, abafa o resto', tip: 'A palma não sai da ponte. No acento ela só alivia, e volta na nota seguinte.',
    chart: riff('6:0+5:2:1+4:2:2 6:0. 6:0. 6:0+5:2:1+4:2:2 6:0. 6:0. 6:0+5:2:1+4:2:2 6:0.', { bpm: 130, repeat: 4, drums: 'metal' }),
  }),
  ladder({
    id: 'fingerpicking', group: 'picking', name: 'Dedilhado', icon: 'headphones', start: 50, goal: 110, hear: 120, after: 'fingerpicking',
    summary: 'Am, C, G e Em, corda por corda', tip: 'Monte o acorde inteiro antes da primeira nota e deixe tudo soar junto.',
    chart: riff('5:0 4:2:2 3:2:3 2:1:1 1:0 2:1:1 3:2:3 4:2:2 5:3:3 4:2:2 3:0 2:1:1 1:0 2:1:1 3:0 4:2:2 6:3:2 4:0 3:0 2:0 1:3:3 2:0 3:0 4:0 6:0 4:2:3 3:0 2:0 1:0 2:0 3:0 4:2:3', { bpm: 110, drums: 'slow', tone: 'clean' }),
  }),
  ladder({
    id: 'spider', group: 'neck', name: 'Aranha', icon: 'spider', start: 75, goal: 150, hear: 240,
    summary: 'Um dedo por casa, uma nota por clique', tip: 'Cada dedo fica na corda até o próximo pousar. Devagar e sem nota morta.',
    // Como na lição: uma nota por batida. Sem bateria, porque o prato bate duas vezes por tempo e confunde.
    chart: riff('6:1 6:2 6:3 6:4 5:1 5:2 5:3 5:4 4:1 4:2 4:3 4:4 3:1 3:2 3:3 3:4 2:1 2:2 2:3 2:4 1:1 1:2 1:3 1:4'.replace(/\S+/g, '$&*1'), { bpm: 150, drums: 'none', tone: 'clean' }),
  }),
  ladder({
    id: 'pentatonic', group: 'neck', name: 'Pentatônica', icon: 'neck', start: 60, goal: 140, hear: 160, after: 'pentatonic', label: 'Desenho',
    summary: 'Os cinco desenhos do solo de rock', tip: 'Palheta para baixo e para cima, sempre. Domine um desenho antes de ir para o vizinho.',
    variants: BOX_SHAPES.map((c, i) => ({ id: String(i + 1), name: `Desenho ${i + 1}`, chart: boxChart(c) })),
  }),
  ladder({
    id: 'legato', group: 'neck', name: 'Ligados', icon: 'cable', start: 50, goal: 120, hear: 130, after: 'legato',
    summary: 'Martele subindo, puxe descendo', tip: 'Só a primeira nota de cada corda leva palheta. As duas têm que sair com o mesmo volume.',
    chart: riff('6:5 6:8h 5:5 5:7h 4:5 4:7h 3:5 3:7h 2:5 2:8h 1:5 1:8h 1:8 1:5p 2:8 2:5p 3:7 3:5p 4:7 4:5p 5:7 5:5p 6:8 6:5p', { bpm: 120, pos: 5, drums: 'slow', tone: 'crunch' }),
  }),
  {
    id: 'notes', type: 'notes', group: 'neck', name: 'Caça-notas', icon: 'tuningFork', minutes: 2, after: 'fretboard-map',
    summary: 'Ache a nota pedida no braço', tip: 'Use as marcações do braço como referência: casas 3, 5, 7 e 9. Na 12 tudo recomeça.',
    measure: { unit: 'min', start: 8, goal: 30 },
    variants: [{ id: 'low', name: 'Cordas 6 e 5' }, { id: 'all', name: 'As seis cordas' }, { id: 'sharps', name: 'Com sustenidos' }],
  },
  ladder({
    id: 'open-gate', group: 'riffs', name: 'Portão aberto', icon: 'garage', start: 60, goal: 130, hear: 140, after: 'show-garage',
    summary: 'Riff do show na garagem', tip: 'As cordas soltas empurram, as notas longas pesam. Deixe o último Mi soar.',
    chart: riff('6:0 6:0 6:3*1 6:0 6:0 6:5*1 6:0 6:0 6:3*1 6:2*1 6:0*1', { bpm: 130, repeat: 2, pos: 2, drums: 'rock' }),
  }),
  ladder({
    id: 'mountain-king', group: 'riffs', name: 'Rei da Montanha', icon: 'horns', start: 60, goal: 150, hear: 160, after: 'show-theater',
    summary: 'A frase de Grieg, em versão metal', tip: 'Decore a frase cantando. A mão corre atrás do que a cabeça já ouve.',
    chart: riff('6:0 6:2 6:3 5:0 5:2 6:3 5:2*1 5:1 6:2 5:1*1 5:0 6:1 5:0*1 6:0 6:2 6:3 5:0 5:2 6:3 5:2 4:2 4:0 5:2 6:3 5:2 4:0*2', { bpm: 150, drums: 'metal' }),
  }),
  ladder({
    id: 'blues-shuffle', group: 'riffs', name: 'Motor do blues', icon: 'bar', start: 60, goal: 140, hear: 150, after: 'blues',
    summary: 'Duas cordas, casa 2 e casa 4', tip: 'O indicador não sai da casa 2. Só o anelar trabalha, e ele pousa de leve.',
    chart: riff(bluesShuffle([[5, 4], [4, 3], [5, 4], [6, 5]]), { bpm: 140, tone: 'crunch' }),
  }),
  {
    id: 'strum', type: 'band', group: 'riffs', name: 'Batida com a banda', icon: 'drums', minutes: 4,
    summary: 'Seus acordes, bateria e ritmo', tip: 'Aqui vale chegar ao fim sem parar. Errou, siga para o próximo compasso.',
    measure: { unit: 'pct', start: 60, goal: 95 },
  },
]

export const exercise = (id: string) => EXERCISES.find((e) => e.id === id)
/** Onde fica o histórico: o exercício e, se houver, a variante. */
export const drillKey = (id: string, variant?: string) => (variant ? `${id}:${variant}` : id)
export const chartOf = (e: LadderExercise, variant?: string): Chart => (e.variants?.find((v) => v.id === variant) ?? e.variants?.[0])?.chart ?? e.chart!
