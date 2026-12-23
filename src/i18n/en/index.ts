import { catalog } from './catalog'
import { chords } from './chords'
import { common } from './common'
import { errors } from './errors'
import { home } from './home'
import { lesson } from './lesson'
import { music } from './music'
import { player } from './player'
import { practice } from './practice'
import { rewards } from './rewards'
import { songs } from './songs'
import { sound } from './sound'
import { theoryUi } from './theoryUi'
import { tuner } from './tuner'
import { arena } from './lessons/arena'
import { bar } from './lessons/bar'
import { club } from './lessons/club'
import { festival } from './lessons/festival'
import { garage } from './lessons/garage'
import { theater } from './lessons/theater'
import { chords as chordsTheory } from './theory/chords'
import { distances as distancesTheory } from './theory/distances'
import { ear as earTheory } from './theory/ear'
import { keys as keysTheory } from './theory/keys'
import { notes as notesTheory } from './theory/notes'
import { progressions as progressionsTheory } from './theory/progressions'
import { rhythm as rhythmTheory } from './theory/rhythm'
import { scales as scalesTheory } from './theory/scales'

/** The reference: every other language has this same shape. */
const en = {
  catalog, chords, common, errors, home, lesson, music, player, practice, rewards, songs, sound, theoryUi, tuner,
  /** What each lesson of the tour says, by stage. */
  lessons: { garage, bar, club, theater, arena, festival },
  /** What each theory lesson says, by theme. */
  theory: {
    notes: notesTheory, distances: distancesTheory, scales: scalesTheory, keys: keysTheory, chords: chordsTheory, progressions: progressionsTheory, rhythm: rhythmTheory, ear: earTheory,
  },
}
export default en
