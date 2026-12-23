import type { IconName } from './icon'
import type { JudgedBy, Mode } from './mode'
import type { HighwaySettings } from './highway'
import type { MonitorSettings, AudioInput, Volumes } from './sound'

/*
 * O que fica guardado no navegador e na conta. Mudar um campo daqui mexe no treino de quem já usa: o valor inicial
 * mora em state/progress.ts, e a junção entre aparelhos em conta/juntar.ts.
 */

export type Version = 'easy' | 'power' | 'original'
export type LessonRecord = { status: 'done' | 'known'; picks: number; at: number }
export type ChordRecord = { level: number; last: number }
export type ImportedSong = { id: string; title: string; artist: string; text: string; bpm: number; strum: string; beats: number; at: number; version?: Version; shift?: number | null; textScale?: number }

/** Um item do treino do dia. */
export type SetItem = { id: string; title: string; text: string; minutes: number; route: string[]; icon: IconName }

/** What makes an attempt harder and should show in the list: how many chords were in the deck, or the speed. */
export type AttemptDetail = { chords: number } | { bpm: number }
export type Attempt = {
  at: number
  /** bpm da volta limpa mais rápida, quantidade por minuto ou porcentagem. 0 é "nada limpo". */
  v: number
  judgedBy: JudgedBy
  /** Certas e total, quando o app contou. */
  hits?: [number, number]
  /** O que muda a dificuldade e precisa aparecer na lista: "6 acordes". */
  detail?: AttemptDetail
}
export type Drills = Record<string, Attempt[]>
/** Quanto tempo cada carta costuma levar, em segundos. A chave é o acorde ou `note:corda:nome`. */
export type Paces = Record<string, { s: number; n: number }>

export type Save = {
  v: 2
  started: boolean
  lessons: Record<string, LessonRecord>
  chords: Record<string, ChordRecord>
  changes: Record<string, number>
  fans: number
  days: Record<string, number>
  goalsMet: Record<string, true>
  trophies: Record<string, number>
  songs: ImportedSong[]
  theory: Record<string, { picks: number; at: number }>
  /** O plano fica fixo no dia: concluir um item não pode trocar os outros. */
  setlist: { day: string; done: string[]; plan?: SetItem[] }
  /** Tentativas de cada exercício, da mais antiga para a mais nova. */
  drills: Drills
  /** Tempo médio por carta de acorde ou nota do braço. */
  paces: Paces
  guitar: string
  leftHanded: boolean
  capo: boolean
  goal: number
  /** Aparelho de onde vem o som da guitarra. id vazio é o padrão do sistema. */
  input: AudioInput
  /** Guitarra ligada por cabo: o app pode tocar a guia sem se ouvir. */
  cable: boolean
  /** Som da guitarra de volta no fone do computador. */
  monitor: MonitorSettings
  judging: Mode
  /** Como as notas aparecem na tela de tocar. */
  highway: HighwaySettings
  /** Volume de cada som na tela de tocar. */
  volumes: Volumes
}
