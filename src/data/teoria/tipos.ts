import type { ScaleId } from '../../music/escalas'
import type { IconName, PatchShape } from '../types'

/** Som para ouvir: lista de grupos de notas (midi) tocados em sequência. */
export type Clip = number[][]
export type Question =
  | { t: 'escolha'; pergunta: string; opcoes: string[]; certa: number; explica: string; ouvir?: Clip }
  /** Tocar teclas. `ordem` exige a sequência; senão vale o conjunto. */
  | { t: 'teclado'; pergunta: string; alvo: number[]; ordem: boolean; dado?: number[]; explica: string }
  | { t: 'relogio'; pergunta: string; alvo: number[]; dado?: number[]; explica: string }
  | { t: 'numero'; pergunta: string; certa: number; sufixo?: string; explica: string }
  | { t: 'montar'; pergunta: string; pecas: string[]; certa: string[]; explica: string }
  /** Encher o compasso com figuras até somar `alvo` tempos. */
  | { t: 'compasso'; pergunta: string; alvo: number; cheio: number[]; explica: string }

export type Demo =
  | { t: 'piano'; notas: number[]; rotulos?: string[] }
  | { t: 'relogio'; notas: number[]; ligar?: 'poligono' | 'quintas' }
  | { t: 'onda' }
  | { t: 'passos'; escala: ScaleId; tonica: string }
  | { t: 'figuras' }
export type Card = { titulo: string; texto: string[]; demo?: Demo; ouvir?: { nome: string; clip: Clip }[] }
export type TheoryLesson = {
  id: string; titulo: string; resumo: string; icon: IconName; patch: PatchShape
  cartoes: Card[]
  /** O nome de cada pergunta vai para o histórico de treino: nunca troque nem reaproveite, só acrescente. */
  perguntas: Record<string, (r: Rng) => Question>
}
export type Theme = { id: string; nome: string; objetivo: string; cor: string; lessons: TheoryLesson[] }

export type Rng = () => number
