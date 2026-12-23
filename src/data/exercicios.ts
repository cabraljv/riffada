import { chordChart, motorBlues, riff, type Chart } from '../music/chart'
import type { Medida } from '../music/evolucao'
import type { IconName } from '../tipos/icone'

export type Grupo = 'acordes' | 'direita' | 'braco' | 'riffs'
export const GRUPOS: { id: Grupo; nome: string }[] = [
  { id: 'acordes', nome: 'Acordes' },
  { id: 'direita', nome: 'Mão da palheta' },
  { id: 'braco', nome: 'Dedos e braço' },
  { id: 'riffs', nome: 'Riffs' },
]

export type Variante = { id: string; nome: string; acordes?: string[]; chart?: Chart }
type Base = {
  id: string
  nome: string
  resumo: string
  dica: string
  icon: IconName
  grupo: Grupo
  minutos: number
  medida: Medida
  /** Lição que ensina isto. O app só sugere depois dela, mas dá para treinar antes. */
  depois?: string
  /** Cada variante tem o próprio histórico. */
  variantes?: Variante[]
}
export type ExercicioEscada = Base & { tipo: 'escada'; chart?: Chart; rotulo?: string; ouve: number }
export type Exercicio = ExercicioEscada | (Base & { tipo: 'cartas' | 'trocas' | 'notas' | 'banda' })

/** O bpm do chart é sempre a meta: a tela de tocar mostra quanto dela você já alcançou. */
const escada = (e: Omit<ExercicioEscada, 'tipo' | 'medida' | 'minutos'> & { inicio: number; meta: number }): ExercicioEscada => {
  const { inicio, meta, ...rest } = e
  const at = (c: Chart): Chart => ({ ...c, bpm: meta })
  return {
    ...rest, tipo: 'escada', minutos: 3, medida: { unidade: 'bpm', inicio, meta },
    ...(rest.chart ? { chart: at(rest.chart) } : {}),
    ...(rest.variantes ? { variantes: rest.variantes.map((v) => (v.chart ? { ...v, chart: at(v.chart) } : v)) } : {}),
  }
}

/** Os cinco desenhos da pentatônica de Lá menor: posição da mão e duas casas por corda, da 6ª à 1ª. */
const CAIXAS: { pos: number; casas: [number, number][] }[] = [
  { pos: 5, casas: [[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]] },
  { pos: 7, casas: [[8, 10], [7, 10], [7, 10], [7, 9], [8, 10], [8, 10]] },
  { pos: 9, casas: [[10, 12], [10, 12], [10, 12], [9, 12], [10, 13], [10, 12]] },
  { pos: 12, casas: [[12, 15], [12, 15], [12, 14], [12, 14], [13, 15], [12, 15]] },
  { pos: 2, casas: [[3, 5], [3, 5], [2, 5], [2, 5], [3, 5], [3, 5]] },
]
function caixa({ pos, casas }: (typeof CAIXAS)[number]): Chart {
  const up = casas.flatMap((c, i) => c.map((f) => `${6 - i}:${f}`))
  // Sobe e desce sem repetir a nota do topo; a última descansa até fechar o compasso.
  const down = [...up].reverse().slice(1)
  return riff([...up, ...down.slice(0, -1), `${down[down.length - 1]}*1`].join(' '), { bpm: 100, pos, tone: 'crunch', drums: 'lento' })
}

const loop = (seq: string, strum: 'baixo4' | 'inteira' = 'baixo4') => chordChart(seq.split(' ').join('|'), strum, { bpm: 120 })
const progressao = (seq: string): Variante => ({ id: seq.replaceAll(' ', '-'), nome: seq, acordes: [...new Set(seq.split(' '))], chart: loop(seq) })

export const EXERCICIOS: Exercicio[] = [
  {
    id: 'cartas', tipo: 'cartas', grupo: 'acordes', nome: 'Cartas de acorde', icon: 'fita', minutos: 2,
    resumo: 'Toque o acorde da carta e ela vira', dica: 'Monte o desenho no ar, antes de encostar nas cordas. Os acordes lentos voltam mais vezes.',
    medida: { unidade: 'min', inicio: 10, meta: 30 },
    variantes: [{ id: 'desenho', nome: 'Com o desenho' }, { id: 'memoria', nome: 'De memória' }],
  },
  {
    id: 'trocas', tipo: 'trocas', grupo: 'acordes', nome: 'Troca de acordes', icon: 'ampulheta', minutos: 2,
    resumo: 'Dois acordes, um minuto', dica: 'Solte a pressão, mova os dedos juntos e pouse. Limpo primeiro, rápido depois.',
    medida: { unidade: 'min', inicio: 15, meta: 60 },
  },
  escada({
    id: 'acordes-no-tempo', grupo: 'acordes', nome: 'Acordes no tempo', icon: 'metronomo', inicio: 60, meta: 120, ouve: 160, rotulo: 'Sequência',
    resumo: 'Um acorde por compasso, sem parar', dica: 'A mão direita nunca espera a esquerda. Se atrasar, solte as cordas e siga.',
    variantes: ['Em E Em E', 'E Am E Am', 'A D E A', 'Em G D C', 'G C D G', 'Am C D Em', 'Am F C G', 'Bm G D A'].map(progressao),
  }),
  escada({
    id: 'batida-classica', grupo: 'direita', nome: 'Batida clássica', icon: 'palheta', inicio: 60, meta: 120, ouve: 160, depois: 'batida-classica',
    resumo: 'Baixo, baixo, cima, cima, baixo, cima', dica: 'O braço balança o tempo todo, mesmo quando a palheta passa sem tocar.',
    chart: chordChart('Em|Em|Em|Em', 'classica', { bpm: 120 }),
  }),
  escada({
    id: 'alternada', grupo: 'direita', nome: 'Palhetada alternada', icon: 'raio', inicio: 50, meta: 110, ouve: 120, depois: 'batida-baixo',
    resumo: 'Quatro notas por batida, baixo e cima', dica: 'Movimento curto, do pulso. Se o antebraço endurecer, desça 10 bpm.',
    chart: riff('5:5 5:7 5:8 5:7 5:5 5:7 5:8 5:7 4:5 4:7 4:8 4:7 4:5 4:7 4:8 4:7'.replace(/\S+/g, '$&*0.25'), { bpm: 110, repeat: 2, pos: 5, drums: 'rock', tone: 'crunch' }),
  }),
  escada({
    id: 'galope', grupo: 'direita', nome: 'Galope', icon: 'caveira', inicio: 60, meta: 120, ouve: 130, depois: 'galope',
    resumo: 'Tá, tá-tá, a cavalgada do metal', dica: 'Abafe com a lateral da mão perto da ponte. A primeira nota de cada grupo é a mais forte.',
    chart: riff('6:0. 6:0.*0.25 6:0.*0.25 6:0. 6:0.*0.25 6:0.*0.25 6:3. 6:3.*0.25 6:3.*0.25 6:2. 6:2.*0.25 6:2.*0.25', { bpm: 130, repeat: 2, pos: 2, drums: 'metal' }),
  }),
  escada({
    id: 'punk', grupo: 'direita', nome: 'Power chords em marcha', icon: 'amp', inicio: 70, meta: 160, ouve: 170, depois: 'power-movel',
    resumo: 'Oito para baixo, mudando de casa', dica: 'Alivie a pressão para deslizar, mas não tire os dedos das cordas.',
    chart: chordChart('G5|C5|A5|G5', 'baixo8', { bpm: 160, drums: 'punk', tone: 'metal' }),
  }),
  escada({
    id: 'acentos', grupo: 'direita', nome: 'Acentos no abafado', icon: 'pedal', inicio: 60, meta: 130, ouve: 140, depois: 'riff-acentos',
    resumo: 'Três, três, dois: abre um, abafa o resto', dica: 'A palma não sai da ponte. No acento ela só alivia, e volta na nota seguinte.',
    chart: riff('6:0+5:2:1+4:2:2 6:0. 6:0. 6:0+5:2:1+4:2:2 6:0. 6:0. 6:0+5:2:1+4:2:2 6:0.', { bpm: 130, repeat: 4, drums: 'metal' }),
  }),
  escada({
    id: 'dedilhado', grupo: 'direita', nome: 'Dedilhado', icon: 'fone', inicio: 50, meta: 110, ouve: 120, depois: 'dedilhado',
    resumo: 'Am, C, G e Em, corda por corda', dica: 'Monte o acorde inteiro antes da primeira nota e deixe tudo soar junto.',
    chart: riff('5:0 4:2:2 3:2:3 2:1:1 1:0 2:1:1 3:2:3 4:2:2 5:3:3 4:2:2 3:0 2:1:1 1:0 2:1:1 3:0 4:2:2 6:3:2 4:0 3:0 2:0 1:3:3 2:0 3:0 4:0 6:0 4:2:3 3:0 2:0 1:0 2:0 3:0 4:2:3', { bpm: 110, drums: 'lento', tone: 'limpo' }),
  }),
  escada({
    id: 'aranha', grupo: 'braco', nome: 'Aranha', icon: 'aranha', inicio: 75, meta: 150, ouve: 240,
    resumo: 'Um dedo por casa, uma nota por clique', dica: 'Cada dedo fica na corda até o próximo pousar. Devagar e sem nota morta.',
    // Como na lição: uma nota por batida. Sem bateria, porque o prato bate duas vezes por tempo e confunde.
    chart: riff('6:1 6:2 6:3 6:4 5:1 5:2 5:3 5:4 4:1 4:2 4:3 4:4 3:1 3:2 3:3 3:4 2:1 2:2 2:3 2:4 1:1 1:2 1:3 1:4'.replace(/\S+/g, '$&*1'), { bpm: 150, drums: 'nenhuma', tone: 'limpo' }),
  }),
  escada({
    id: 'pentatonica', grupo: 'braco', nome: 'Pentatônica', icon: 'braco', inicio: 60, meta: 140, ouve: 160, depois: 'pentatonica', rotulo: 'Desenho',
    resumo: 'Os cinco desenhos do solo de rock', dica: 'Palheta para baixo e para cima, sempre. Domine um desenho antes de ir para o vizinho.',
    variantes: CAIXAS.map((c, i) => ({ id: String(i + 1), nome: `Desenho ${i + 1}`, chart: caixa(c) })),
  }),
  escada({
    id: 'ligados', grupo: 'braco', nome: 'Ligados', icon: 'cabo', inicio: 50, meta: 120, ouve: 130, depois: 'ligados',
    resumo: 'Martele subindo, puxe descendo', dica: 'Só a primeira nota de cada corda leva palheta. As duas têm que sair com o mesmo volume.',
    chart: riff('6:5 6:8h 5:5 5:7h 4:5 4:7h 3:5 3:7h 2:5 2:8h 1:5 1:8h 1:8 1:5p 2:8 2:5p 3:7 3:5p 4:7 4:5p 5:7 5:5p 6:8 6:5p', { bpm: 120, pos: 5, drums: 'lento', tone: 'crunch' }),
  }),
  {
    id: 'notas', tipo: 'notas', grupo: 'braco', nome: 'Caça-notas', icon: 'diapasao', minutos: 2, depois: 'mapa',
    resumo: 'Ache a nota pedida no braço', dica: 'Use as marcações do braço como referência: casas 3, 5, 7 e 9. Na 12 tudo recomeça.',
    medida: { unidade: 'min', inicio: 8, meta: 30 },
    variantes: [{ id: 'graves', nome: 'Cordas 6 e 5' }, { id: 'todas', nome: 'As seis cordas' }, { id: 'sustenidos', nome: 'Com sustenidos' }],
  },
  escada({
    id: 'portao', grupo: 'riffs', nome: 'Portão aberto', icon: 'garagem', inicio: 60, meta: 130, ouve: 140, depois: 'show-garagem',
    resumo: 'Riff do show na garagem', dica: 'As cordas soltas empurram, as notas longas pesam. Deixe o último Mi soar.',
    chart: riff('6:0 6:0 6:3*1 6:0 6:0 6:5*1 6:0 6:0 6:3*1 6:2*1 6:0*1', { bpm: 130, repeat: 2, pos: 2, drums: 'rock' }),
  }),
  escada({
    id: 'montanha', grupo: 'riffs', nome: 'Rei da Montanha', icon: 'chifres', inicio: 60, meta: 150, ouve: 160, depois: 'show-teatro',
    resumo: 'A frase de Grieg, em versão metal', dica: 'Decore a frase cantando. A mão corre atrás do que a cabeça já ouve.',
    chart: riff('6:0 6:2 6:3 5:0 5:2 6:3 5:2*1 5:1 6:2 5:1*1 5:0 6:1 5:0*1 6:0 6:2 6:3 5:0 5:2 6:3 5:2 4:2 4:0 5:2 6:3 5:2 4:0*2', { bpm: 150, drums: 'metal' }),
  }),
  escada({
    id: 'motor-blues', grupo: 'riffs', nome: 'Motor do blues', icon: 'bar', inicio: 60, meta: 140, ouve: 150, depois: 'blues',
    resumo: 'Duas cordas, casa 2 e casa 4', dica: 'O indicador não sai da casa 2. Só o anelar trabalha, e ele pousa de leve.',
    chart: riff(motorBlues([[5, 4], [4, 3], [5, 4], [6, 5]]), { bpm: 140, tone: 'crunch' }),
  }),
  {
    id: 'batida', tipo: 'banda', grupo: 'riffs', nome: 'Batida com a banda', icon: 'bateria', minutos: 4,
    resumo: 'Seus acordes, bateria e ritmo', dica: 'Aqui vale chegar ao fim sem parar. Errou, siga para o próximo compasso.',
    medida: { unidade: 'pct', inicio: 60, meta: 95 },
  },
]

export const exercicio = (id: string) => EXERCICIOS.find((e) => e.id === id)
/** Onde fica o histórico: o exercício e, se houver, a variante. */
export const chaveDe = (id: string, variante?: string) => (variante ? `${id}:${variante}` : id)
export const chartDe = (e: ExercicioEscada, variante?: string): Chart => (e.variantes?.find((v) => v.id === variante) ?? e.variantes?.[0])?.chart ?? e.chart!
