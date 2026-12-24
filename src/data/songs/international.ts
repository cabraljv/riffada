import { chordChart } from '../../music/chart'
import type { Song } from './types'

/** Only simplified chord progressions. No lyrics, riffs or solos. */
export const INTERNATIONAL: Song[] = [
  {
    id: 'zombie', title: 'Zombie', artist: 'The Cranberries', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('Em | C | G | D', 'down8', { bpm: 84, repeat: 6 }),
  },
  {
    id: 'heavens-door', title: "Knockin' on Heaven's Door", artist: 'Bob Dylan, Guns N’ Roses', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('G D | Am | G D | C', 'classic', { bpm: 70, repeat: 6 }),
  },
  {
    id: 'self-esteem', title: 'Self Esteem', artist: 'The Offspring', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('A5 F5 | C5 G5', 'down8', { bpm: 104, repeat: 12, tone: 'metal' }),
  },
  {
    id: 'about-a-girl', title: 'About a Girl', artist: 'Nirvana', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('Em G', 'down4', { bpm: 132, repeat: 16 }),
  },
  {
    id: 'when-i-come-around', title: 'When I Come Around', artist: 'Green Day', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('G D | Em C', 'down8', { bpm: 98, repeat: 8 }),
  },
  {
    id: 'sweet-child', title: "Sweet Child O' Mine", artist: 'Guns N’ Roses', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('D | D | C | C | G | G | D | D', 'classic', { bpm: 125, repeat: 3 }),
  },
  {
    id: 'seen-the-rain', title: 'Have You Ever Seen the Rain', artist: 'Creedence Clearwater Revival', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('C | C | C | C | G | G | C | C | Fmaj7 | G | C | Am | Fmaj7 | G | C | Am | Fmaj7 | G | C | C', 'classic', { bpm: 116, repeat: 2 }),
  },
  {
    id: 'simple-man', title: 'Simple Man', artist: 'Lynyrd Skynyrd', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('C | G | Am | Am', 'classic', { bpm: 119, repeat: 6 }),
  },
  {
    id: 'fade-to-black', title: 'Fade to Black', artist: 'Metallica', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('Am | C | G | Em', 'classic', { bpm: 113, repeat: 6, tone: 'clean' }),
  },
  {
    id: 'wild-thing', title: 'Wild Thing', artist: 'The Troggs', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('A D | E D', 'down4', { bpm: 102, repeat: 8 }),
  },
  {
    id: 'boulevard', title: 'Boulevard of Broken Dreams', artist: 'Green Day', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('Em G | D A | Em G | D A | C G | D Em | C G | D Em', 'down8', { bpm: 84, repeat: 3 }),
  },
  {
    id: 'you-shook-me', title: 'You Shook Me All Night Long', artist: 'AC/DC', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('G | C G | D | C G', 'down8', { bpm: 127, repeat: 6 }),
  },
  {
    id: 'nothing-else-matters', title: 'Nothing Else Matters', artist: 'Metallica', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('Em | D C | Em | D C | Em | D C | G B7 | Em', 'six', { bpm: 142, repeat: 4, tone: 'clean' }),
  },
  {
    id: 'paranoid', title: 'Paranoid', artist: 'Black Sabbath', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('E5 | E5 | D5 | G5 D5', 'down4', { bpm: 163, repeat: 8, drums: 'metal', tone: 'metal' }),
  },
  {
    id: 'teen-spirit', title: 'Smells Like Teen Spirit', artist: 'Nirvana', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('F5 Bb5 | Ab5 Db5', 'down8', { bpm: 117, repeat: 8, tone: 'metal' }),
  },
  {
    id: 'fear-of-the-dark', title: 'Fear of the Dark', artist: 'Iron Maiden', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('D5 | Bb5 | C5 | C5', 'down4', { bpm: 150, repeat: 6, drums: 'metal', tone: 'metal' }),
  },
  {
    id: 'creep', title: 'Creep', artist: 'Radiohead', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('G | G | B | B | C | C | Cm | Cm', 'classic', { bpm: 92, repeat: 3, tone: 'clean' }),
  },
  {
    id: 'blitzkrieg-bop', title: 'Blitzkrieg Bop', artist: 'Ramones', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('A5 | D5 E5 | A5 | D5 E5 | A5 | D5 E5 | A5 | D5 A5', 'down4', { bpm: 177, repeat: 4, drums: 'punk', tone: 'metal' }),
  },
  {
    id: 'basket-case', title: 'Basket Case', artist: 'Green Day', type: 'chords', level: 3, rights: 'commercial', loop: true,
    chart: chordChart('Eb5 | Bb5 | C5 | G5 | Ab5 | Eb5 | Bb5 | Bb5', 'down8', { bpm: 170, repeat: 3, drums: 'punk', tone: 'metal' }),
  },
]
