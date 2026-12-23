import type { Drums } from '../../music/chart'
import type { ChordTail, ScaleId } from '../../music/escalas'
import type { Banda, Faixa } from '../../music/trecho'
import type { IconName } from '../../tipos/icone'
import type { PatchShape } from '../types'

/** Som para ouvir: lista de grupos de notas (midi) tocados em sequência. */
export type Clip = number[][]
/** Um trecho para ouvir. Com `banda`, os grupos são acordes (baixo primeiro) tocados por baixo, guitarra e bateria. */
export type Trecho = Faixa & {
  banda?: Omit<Banda, 'gira'>
  /** Escala que o desenho mostra enquanto este trecho toca. */
  escala?: ScaleId
  /** O relógio risca o caminho nota por nota. */
  risca?: boolean
}
/** O que toca depois da resposta, para a explicação também ser ouvida. */
export type Mostra = Omit<Trecho, 'nome' | 'escala' | 'risca' | 'gira'>
export type Question = Pergunta & { mostra?: Mostra }
type Pergunta =
  /** `passo` é a duração de cada grupo do som, em segundos. */
  | { t: 'escolha'; pergunta: string; opcoes: string[]; certa: number; explica: string; ouvir?: Clip; passo?: number }
  /** Tocar teclas. `ordem` exige a sequência; senão vale o conjunto. */
  | { t: 'teclado'; pergunta: string; alvo: number[]; ordem: boolean; dado?: number[]; explica: string; ouvir?: Clip }
  | { t: 'relogio'; pergunta: string; alvo: number[]; dado?: number[]; explica: string }
  | { t: 'numero'; pergunta: string; certa: number; sufixo?: string; explica: string }
  | { t: 'montar'; pergunta: string; pecas: string[]; certa: string[]; explica: string }
  /** Encher o compasso com figuras até somar `alvo` tempos. */
  | { t: 'compasso'; pergunta: string; alvo: number; cheio: number[]; explica: string }

export type Demo =
  | { t: 'piano'; notas: number[]; rotulos?: string[] }
  | { t: 'relogio'; notas: number[]; ligar?: 'poligono' | 'quintas' }
  | { t: 'onda' }
  /** A escala como régua e polígono. Com `compara`, troca de receita sem sair da tônica. */
  | { t: 'passos'; escala: ScaleId; tonica: string; compara?: ScaleId[]; clima?: boolean }
  | { t: 'figuras' }
  /** A corda dividida em partes: cada harmônico soa no toque. */
  | { t: 'corda' }
  /** Notas iguais agrupadas por acentos. `tempos` é quanto dura a linha inteira. `junto` toca as linhas ao mesmo tempo. */
  | { t: 'pulsos'; linhas: Pulso[]; bateria?: Drums; pe?: number | 'grupo'; junto?: string }
  /** Linhas de acordes, uma embaixo da outra. `comuns` mostra as notas que a linha divide. */
  | { t: 'quadro'; linhas: { nome: string; acordes: string[] }[]; comuns?: boolean }
  /** Os doze passos iguais da oitava, em hertz. */
  | { t: 'degraus' }
  /** Uma corda com casas, para medir distância com o dedo. */
  | { t: 'casas' }
  /** Somar no relógio: de onde sai e quanto anda. */
  | { t: 'soma'; de: number; anda: number }
  | { t: 'intervalos' }
  /** Duas ondas sobrepostas, com os pontos em que encaixam. */
  | { t: 'encaixe' }
  | { t: 'distorcao' }
  /** O desenho fica parado e a casa muda de lugar. */
  | { t: 'casa'; escala: ScaleId; tonica: string; graus: number[] }
  /** Tocar por cima de uma banda, só com notas que servem. */
  | { t: 'improviso'; notas: number[]; nomes: string[]; base: number[][]; banda: Omit<Banda, 'gira'>; piano?: boolean }
  | { t: 'quintas' }
  | { t: 'transpor' }
  /** Acordes como pilhas de terças. */
  | { t: 'pilha'; opcoes: { nome: string; tail: ChordTail | '+'; fala: string }[] }
  | { t: 'inversao' }
  | { t: 'campo' }
  /** Os trechos do cartão com as vozes ligadas de acorde em acorde. */
  | { t: 'vozes'; baixo?: boolean }
  /** Os trechos do cartão como desenho de melodia. */
  | { t: 'melodia' }
  | { t: 'ponto' }
  | { t: 'andamento' }
  | { t: 'palmas' }
  | { t: 'fracao' }
export type Pulso = { nome: string; grupos: number[]; tempos: number }
export type Card = { titulo: string; texto: string[]; demo: Demo; ouvir?: Trecho[] }
export type TheoryLesson = {
  id: string; titulo: string; resumo: string; icon: IconName; patch: PatchShape
  cartoes: Card[]
  /** O nome de cada pergunta vai para o histórico de treino: nunca troque nem reaproveite, só acrescente. */
  perguntas: Record<string, (r: Rng) => Question>
}
export type Theme = { id: string; nome: string; objetivo: string; cor: string; lessons: TheoryLesson[] }

export type Rng = () => number
