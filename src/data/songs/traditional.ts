import { chordChart, riff } from '../../music/chart'
import type { Song } from './types'

/** Folk songs, anthems and nursery rhymes in the public domain. */
export const TRADITIONAL: Song[] = [
  {
    id: 'happy-birthday', title: 'Happy Birthday', artist: 'Traditional melody', type: 'riff', level: 1, rights: 'public',
    chart: riff('r*2 3:0*0.75 3:0*0.25 3:2*1 3:0*1 2:1*1 2:0*2 3:0*0.75 3:0*0.25 3:2*1 3:0*1 2:3*1 2:1*2 3:0*0.75 3:0*0.25 1:3*1 1:0*1 2:1*1 2:0*1 3:2*1 1:1*0.75 1:1*0.25 1:0*1 2:1*1 2:3*1 2:1*3', { bpm: 96, meter: 3, drums: 'waltz', tone: 'crunch' }),
  },
  {
    id: 'jingle-bells', title: 'Jingle Bells', artist: 'James Lord Pierpont', type: 'riff', level: 1, rights: 'public',
    chart: riff(`2:0*1 2:0*1 2:0*2 | 2:0*1 2:0*1 2:0*2 | 2:0*1 2:3*1 3:0*1.5 3:2 | 2:0*4 | 2:1*1 2:1*1 2:1*1.5 2:1 | 2:1*1 2:0*1 2:0*1 2:0 2:0 | 2:0*1 3:2*1 3:2*1 2:0*1 | 3:2*2 2:3*2
      | 2:0*1 2:0*1 2:0*2 | 2:0*1 2:0*1 2:0*2 | 2:0*1 2:3*1 3:0*1.5 3:2 | 2:0*4 | 2:1*1 2:1*1 2:1*1.5 2:1 | 2:1*1 2:0*1 2:0*1 2:0 2:0 | 2:3*1 2:3*1 2:1*1 3:2*1 | 3:0*4`, { bpm: 132, drums: 'punk', tone: 'crunch' }),
  },
  {
    id: 'silent-night', title: 'Silent Night', artist: 'Franz Gruber', type: 'riff', level: 1, rights: 'public',
    chart: riff(`3:0*1.5 3:2 3:0*1 4:2*3 | 3:0*1.5 3:2 3:0*1 4:2*3 | 2:3*2 2:3*1 2:0*3 | 2:1*2 2:1*1 3:0*3
      | 3:2*2 3:2*1 2:1*1.5 2:0 3:2*1 | 3:0*1.5 3:2 3:0*1 4:2*3 | 3:2*2 3:2*1 2:1*1.5 2:0 3:2*1 | 3:0*1.5 3:2 3:0*1 4:2*3
      | 2:3*2 2:3*1 1:1*1.5 2:3 2:0*1 | 2:1*3 1:0*3 | 2:1*1.5 3:0 4:2*1 3:0*1.5 4:3 4:0*1 | 5:3*6`, { bpm: 132, meter: 6, drums: 'six', tone: 'crunch' }),
  },
  {
    id: 'casinha-pequenina', title: 'A Casinha Pequenina', artist: 'Brazilian folk song', type: 'riff', level: 1, rights: 'public',
    chart: riff(`r 3:2 3:2 3:2 | 3:2 2:1 3:3 3:2 | 3:2 3:0 4:4 3:0 | 3:3*2 | r*1 4:2 4:2 | 4:3 3:0 3:2 3:3 | 3:2*2
      | r 3:2 3:2 3:2 | 3:2 2:1 3:3 3:2 | 3:2 3:0 4:4 3:0 | 3:3*2 | r*1 4:2 4:2 | 4:3 3:0 3:2 3:3 | 3:2*2
      | 3:3*1 3:3 3:2 | 3:0 3:0 3:3 3:2 | 3:0 4:3 3:2 3:0 | 4:3 3:2 3:0 4:3 | 4:2*1 3:0*1 | 4:3*1 4:2*1 | 3:2*2
      | 3:3*1 3:3 3:2 | 3:0 3:0 3:3 3:2 | 3:0 4:3 3:2 3:0 | 4:3 3:2 3:0 4:3 | 4:2*1 3:0*1 | 5:4*1 4:2*1 | 4:0*2`, { bpm: 72, meter: 2, drums: 'slow', tone: 'clean' }),
  },
  {
    id: 'greensleeves', title: 'Greensleeves', artist: '16th century English song', type: 'riff', level: 2, rights: 'public',
    chart: riff(`r*2 3:2*1 | 2:1*2 2:3*1 | 1:0*1.5 1:1 1:0*1 | 2:3*2 2:0*1 | 3:0*1.5 3:2 2:0*1 | 2:1*2 3:2*1 | 3:2*1.5 3:1 3:2*1 | 2:0*2 3:1*1 | 4:2*2 3:2*1
      | 2:1*2 2:3*1 | 1:0*1.5 1:1 1:0*1 | 2:3*2 2:0*1 | 3:0*1.5 3:2 2:0*1 | 2:1*1.5 2:0 3:2*1 | 3:1*1.5 4:4 3:1*1 | 3:2*3 | 3:2*3
      | 1:3*3 | 1:3*1.5 1:2 1:0*1 | 2:3*2 2:0*1 | 3:0*1.5 3:2 2:0*1 | 2:1*2 3:2*1 | 3:2*1.5 3:1 3:2*1 | 2:0*2 3:1*1 | 4:2*3
      | 1:3*3 | 1:3*1.5 1:2 1:0*1 | 2:3*2 2:0*1 | 3:0*1.5 3:2 2:0*1 | 2:1*1.5 2:0 3:2*1 | 3:1*1.5 4:4 3:1*1 | 3:2*3 | 3:2*3`, { bpm: 126, meter: 3, drums: 'waltz', tone: 'crunch' }),
  },
  {
    id: 'drunken-sailor', title: 'Drunken Sailor', artist: 'Sea shanty', type: 'riff', level: 2, rights: 'public',
    chart: riff(`2:0*1 2:0 2:0 2:0*1 2:0 2:0 | 2:0*1 4:2*1 3:0*1 2:0*1 | 3:2*1 3:2 3:2 3:2*1 3:2 3:2 | 3:2*1 4:0*1 4:4*1 3:2*1
      | 2:0*1 2:0 2:0 2:0*1 2:0 2:0 | 2:0*1 2:2*1 2:3*1 1:0*1 | 2:3*1 2:0*1 3:2*1 4:4*1 | 4:2*2 4:2*2`, { bpm: 116, repeat: 3, drums: 'punk' }),
  },
  {
    id: 'korobeiniki', title: 'Korobeiniki', artist: 'Russian folk song', type: 'riff', level: 3, rights: 'public',
    chart: riff('1:0*1 2:0 2:1 2:3*1 2:1 2:0 3:2*1 3:2 2:1 1:0*1 2:3 2:1 2:0*1.5 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*2 r 2:3*1 1:1 1:5:4*1 1:3 1:1 1:0*1.5 2:1 1:0*1 2:3 2:1 2:0*1 2:0 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*1 r*1', { bpm: 126, repeat: 2, drums: 'metal' }),
  },
  {
    id: 'rising-sun', title: 'The House of the Rising Sun', artist: 'Traditional song', type: 'chords', level: 2, rights: 'public',
    chart: chordChart('Am | C | D | Fmaj7 | Am | C | E | E | Am | C | D | Fmaj7 | Am | E | Am | E', 'six', { bpm: 168, repeat: 2, tone: 'clean' }),
  },
  {
    id: 'amazing', title: 'Amazing Grace', artist: 'Traditional hymn', type: 'chords', level: 1, rights: 'public',
    chart: chordChart('G | G | C | G | G | G | D | D | G | G | C | G | G | D | G | G', 'waltz', { bpm: 84, repeat: 2, tone: 'clean' }),
  },
  {
    id: 'saints', title: 'When the Saints Go Marching In', artist: 'Traditional spiritual', type: 'chords', level: 1, rights: 'public',
    chart: chordChart('G | G | G | G | G | G | D | D | G | G | C | C | G | D | G | G', 'classic', { bpm: 120, repeat: 2 }),
  },
  {
    id: 'in-the-pines', title: 'In the Pines', artist: 'Traditional song', type: 'chords', level: 2, rights: 'public',
    chart: chordChart('E | E | A | G | B7 | B7 | E | E', 'waltz', { bpm: 108, repeat: 5 }),
  },
]
