import type { Chart } from '../music/chart'

export type IconName =
  | 'garagem' | 'bar' | 'clube' | 'teatro' | 'arena' | 'festival'
  | 'palheta' | 'amp' | 'metronomo' | 'vinil' | 'fita' | 'braco' | 'afinador' | 'trofeu' | 'fogo'
  | 'ingresso' | 'microfone' | 'cadeado' | 'caveira' | 'raio' | 'bateria' | 'fone' | 'pedal'
  | 'guitarra' | 'chifres' | 'cabo' | 'van' | 'estrela' | 'aranha' | 'ampulheta' | 'colete' | 'ferrugem' | 'piano' | 'relogio' | 'diapasao'

export type PatchShape = 'circulo' | 'escudo' | 'losango' | 'palheta' | 'caixao' | 'hexagono' | 'faixa'

export type Spot = 'capa' | 'inteira' | 'corpo' | 'braco' | 'mao' | 'cabeca' | 'captadores' | 'ponte' | 'botoes' | 'olhos'

export type Step =
  | { t: 'ler'; titulo: string; texto: string[]; dica?: string; foco?: Spot; acorde?: string; marcas?: string }
  | { t: 'partes' }
  | { t: 'mao' }
  | { t: 'afinar' }
  | { t: 'ache'; alvos: { string: number; fret: number }[] }
  | { t: 'quiz'; pergunta: string; opcoes: string[]; certa: number; explica: string; acorde?: string }
  | { t: 'acorde'; acorde: string; dicas: string[] }
  | { t: 'troca'; acordes: [string, string]; segundos: number; meta: number; dica: string }
  | { t: 'tocar'; titulo: string; texto: string; chart: Chart; vezes?: number }

export type Lesson = {
  id: string
  titulo: string
  resumo: string
  icon: IconName
  patch: PatchShape
  minutos: number
  /** Acordes que passam a contar como conhecidos ao concluir. */
  ensina?: string[]
  show?: boolean
  steps: Step[]
}

export type Stage = {
  id: string
  nome: string
  objetivo: string
  publico: string
  icon: IconName
  cor: string
  lessons: Lesson[]
}
