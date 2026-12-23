import type { Drums } from '../../music/chart'
import type { ChordTail, ScaleId } from '../../music/scales'
import type { Band, Track } from '../../music/snippet'
import type { IconName } from '../../types/icon'
import type { PatchShape } from '../types'

/** Som para ouvir: lista de grupos de notas (midi) tocados em sequência. */
export type Clip = number[][]
/** Um trecho para ouvir. Com `banda`, os grupos são acordes (baixo primeiro) tocados por baixo, guitarra e bateria. */
export type Snippet = Track & {
  band?: Omit<Band, 'loops'>
  /** Escala que o desenho mostra enquanto este trecho toca. */
  scale?: ScaleId
  /** O relógio risca o caminho nota por nota. */
  draws?: boolean
}
/** O que toca depois da resposta, para a explicação também ser ouvida. */
export type Showcase = Omit<Snippet, 'name' | 'scale' | 'draws' | 'loops'>
export type Question = Prompt & { showcase?: Showcase }
type Prompt =
  /** `passo` é a duração de cada grupo do som, em segundos. */
  | { t: 'choice'; question: string; options: string[]; answer: number; explain: string; listen?: Clip; step?: number }
  /** Tocar teclas. `ordem` exige a sequência; senão vale o conjunto. */
  | { t: 'keyboard'; question: string; target: number[]; order: boolean; given?: number[]; explain: string; listen?: Clip }
  | { t: 'clock'; question: string; target: number[]; given?: number[]; explain: string }
  | { t: 'number'; question: string; answer: number; suffix?: string; explain: string }
  | { t: 'build'; question: string; pieces: string[]; answer: string[]; explain: string }
  /** Encher o compasso com figuras até somar `alvo` tempos. */
  | { t: 'bar'; question: string; target: number; filled: number[]; explain: string }

export type Demo =
  | { t: 'piano'; notes: number[]; labels?: string[] }
  | { t: 'clock'; notes: number[]; start?: 'polygon' | 'fifths' }
  | { t: 'wave' }
  /** A escala como régua e polígono. Com `compara`, troca de receita sem sair da tônica. */
  | { t: 'steps'; scale: ScaleId; tonic: string; compare?: ScaleId[]; mood?: boolean }
  | { t: 'values' }
  /** A corda dividida em partes: cada harmônico soa no toque. */
  | { t: 'string' }
  /** Notas iguais agrupadas por acentos. `tempos` é quanto dura a linha inteira. `junto` toca as linhas ao mesmo tempo. */
  | { t: 'pulses'; rows: Pulse[]; drums?: Drums; foot?: number | 'group'; shared?: string }
  /** Linhas de acordes, uma embaixo da outra. `comuns` mostra as notas que a linha divide. */
  | { t: 'grid'; rows: { name: string; chords: string[] }[]; common?: boolean }
  /** Os doze passos iguais da oitava, em hertz. */
  | { t: 'semitones' }
  /** Uma corda com casas, para medir distância com o dedo. */
  | { t: 'frets' }
  /** Somar no relógio: de onde sai e quanto anda. */
  | { t: 'sum'; from: number; advance: number }
  | { t: 'intervals' }
  /** Duas ondas sobrepostas, com os pontos em que encaixam. */
  | { t: 'wave-fit' }
  | { t: 'distortion' }
  /** O desenho fica parado e a casa muda de lugar. */
  | { t: 'home'; scale: ScaleId; tonic: string; degrees: number[] }
  /** Tocar por cima de uma banda, só com notas que servem. */
  | { t: 'improv'; notes: number[]; names: string[]; base: number[][]; band: Omit<Band, 'loops'>; piano?: boolean }
  | { t: 'fifths' }
  | { t: 'transpose' }
  /** Acordes como pilhas de terças. */
  | { t: 'stack'; options: { name: string; tail: ChordTail | '+'; line: string }[] }
  | { t: 'inversion' }
  | { t: 'field' }
  /** Os trechos do cartão com as vozes ligadas de acorde em acorde. */
  | { t: 'voices'; bass?: boolean }
  /** Os trechos do cartão como desenho de melodia. */
  | { t: 'melody' }
  | { t: 'dot' }
  | { t: 'tempo' }
  | { t: 'claps' }
  | { t: 'time-signature' }
export type Pulse = { name: string; groups: number[]; beats: number }
export type Card = { title: string; text: string[]; demo: Demo; listen?: Snippet[] }
export type TheoryLesson = {
  id: string; title: string; summary: string; icon: IconName; patch: PatchShape
  cards: Card[]
  /** O nome de cada pergunta vai para o histórico de treino: nunca troque nem reaproveite, só acrescente. */
  questions: Record<string, (r: Rng) => Question>
}
export type Theme = { id: string; name: string; objective: string; color: string; lessons: TheoryLesson[] }

export type Rng = () => number
