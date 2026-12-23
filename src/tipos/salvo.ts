import type { IconName } from './icone'
import type { Juiz, Mode } from './modo'
import type { Pista } from './pista'
import type { Ajuste, AudioInput, Volumes } from './som'

/*
 * O que fica guardado no navegador e na conta. Mudar um campo daqui mexe no treino de quem já usa: o valor inicial
 * mora em state/progress.ts, e a junção entre aparelhos em conta/juntar.ts.
 */

export type Versao = 'facil' | 'power' | 'original'
export type LessonRecord = { status: 'feita' | 'sabia'; palhetas: number; em: number }
export type ChordRecord = { nivel: number; ultimo: number }
export type ImportedSong = { id: string; titulo: string; artista: string; texto: string; bpm: number; batida: string; tempos: number; em: number; versao?: Versao; tom?: number | null; letra?: number }

/** Um item do treino do dia. */
export type SetItem = { id: string; titulo: string; texto: string; minutos: number; rota: string[]; icon: IconName }

export type Tentativa = {
  em: number
  /** bpm da volta limpa mais rápida, quantidade por minuto ou porcentagem. 0 é "nada limpo". */
  v: number
  juiz: Juiz
  /** Certas e total, quando o app contou. */
  de?: [number, number]
  /** O que muda a dificuldade e precisa aparecer na lista: "6 acordes". */
  obs?: string
}
export type Treinos = Record<string, Tentativa[]>
/** Quanto tempo cada carta costuma levar, em segundos. A chave é o acorde ou `nota:corda:nome`. */
export type Ritmos = Record<string, { s: number; n: number }>

export type Save = {
  v: 1
  comecou: boolean
  lessons: Record<string, LessonRecord>
  chords: Record<string, ChordRecord>
  trocas: Record<string, number>
  fas: number
  dias: Record<string, number>
  metas: Record<string, true>
  trofeus: Record<string, number>
  musicas: ImportedSong[]
  teoria: Record<string, { palhetas: number; em: number }>
  /** O plano fica fixo no dia: concluir um item não pode trocar os outros. */
  setlist: { dia: string; feitos: string[]; plano?: SetItem[] }
  /** Tentativas de cada exercício, da mais antiga para a mais nova. */
  treinos: Treinos
  /** Tempo médio por carta de acorde ou nota do braço. */
  ritmos: Ritmos
  guitarra: string
  canhoto: boolean
  capo: boolean
  meta: number
  /** Aparelho de onde vem o som da guitarra. id vazio é o padrão do sistema. */
  entrada: AudioInput
  /** Guitarra ligada por cabo: o app pode tocar a guia sem se ouvir. */
  cabo: boolean
  /** Som da guitarra de volta no fone do computador. */
  retorno: Ajuste
  avaliar: Mode
  /** Quem avalia nos exercícios; `auto` segue `avaliar`, que é o das músicas. */
  avaliarTreino: Mode | 'auto'
  /** Como as notas aparecem na tela de tocar. */
  pista: Pista
  /** Volume de cada som na tela de tocar. */
  volumes: Volumes
}
