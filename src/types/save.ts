import type { Goal } from './goal'
import type { IconName } from './icon'
import type { JudgedBy, Mode } from './mode'
import type { HighwaySettings } from './highway'
import type { MonitorSettings, AudioInput, Volumes } from './sound'

/*
 * What is stored in the browser and in the account. Changing a field here touches the practice of whoever already uses the app:
 * the initial value lives in state/progress.ts, and the merge between devices in account/merge.ts.
 */

export type Version = 'easy' | 'power' | 'original'
export type LessonRecord = { status: 'done' | 'known'; picks: number; at: number }
export type ChordRecord = { level: number; last: number }
export type ImportedSong = { id: string; title: string; artist: string; text: string; bpm: number; strum: string; beats: number; at: number; version?: Version; shift?: number | null; textScale?: number }

/** An item of the setlist of the day. */
export type SetItem = {
  id: string
  minutes: number
  route: string[]
  icon: IconName
  /** Why it is on the list today. The words are chosen on screen, so the plan survives a change of language. */
  why: SetReason
}
export type SetReason = { t: 'tune' | 'rusty' | 'record' | 'everything' | 'summary' | 'theory' | 'song' } | { t: 'goal'; goal: Goal }

/** What makes an attempt harder and should show in the list: how many chords were in the deck, or the speed. */
export type AttemptDetail = { chords: number } | { bpm: number }
export type Attempt = {
  at: number
  /** bpm of the fastest clean lap, how many per minute or a percentage. 0 is "nothing clean". */
  v: number
  judgedBy: JudgedBy
  /** Right ones and total, when the app counted. */
  hits?: [number, number]
  /** What changes the difficulty and has to show in the list: "6 chords". */
  detail?: AttemptDetail
}
export type Drills = Record<string, Attempt[]>
/** How long each card usually takes, in seconds. The key is the chord or `note:string:name`. */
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
  /** The plan is fixed for the day: finishing an item must not change the others. */
  setlist: { day: string; done: string[]; plan?: SetItem[] }
  /** Attempts at each exercise, from the oldest to the newest. */
  drills: Drills
  /** Average time per chord card or note on the neck. */
  paces: Paces
  guitar: string
  leftHanded: boolean
  capo: boolean
  goal: number
  /** Device the guitar sound comes from. An empty id is the system default. */
  input: AudioInput
  /** Guitar plugged in by cable: the app can play the guide without hearing itself. */
  cable: boolean
  /** The guitar sound back in the computer's headphones. */
  monitor: MonitorSettings
  judging: Mode
  /** Who judges in the exercises; `auto` follows `judging`, which is the one for songs. */
  judgingPractice: Mode | 'auto'
  /** How the notes appear on the play screen. */
  highway: HighwaySettings
  /** Volume of each sound on the play screen. */
  volumes: Volumes
}
