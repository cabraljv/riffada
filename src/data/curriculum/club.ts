import { chordChart, bluesShuffle, riff } from '../../music/chart'
import type { Stage } from '../types'

export const club: Stage = {
  id: 'club', icon: 'club', color: '#9b6bff',
  lessons: [
    {
      id: 'g', icon: 'amp', patch: 'shield', minutes: 7, teaches: ['G'],
      steps: [
        { t: 'chord', chord: 'G' },
        { t: 'change', chords: ['Em', 'G'], seconds: 60, goal: 22 },
        { t: 'change', chords: ['G', 'D'], seconds: 60, goal: 18 },
      ],
    },
    {
      id: 'c', icon: 'vinyl', patch: 'circle', minutes: 7, teaches: ['C'],
      steps: [
        { t: 'chord', chord: 'C' },
        { t: 'change', chords: ['C', 'Am'], seconds: 60, goal: 26 },
        { t: 'change', chords: ['G', 'C'], seconds: 60, goal: 18 },
      ],
    },
    {
      id: 'dm', icon: 'hourglass', patch: 'coffin', minutes: 6, teaches: ['Dm'],
      steps: [
        { t: 'chord', chord: 'Dm' },
        { t: 'change', chords: ['Am', 'Dm'], seconds: 60, goal: 22 },
      ],
    },
    {
      id: 'classic-strum', icon: 'metronome', patch: 'hexagon', minutes: 9,
      steps: [
        { t: 'read', key: 'read1', focus: 'pickups' },
        { t: 'play', key: 'play1', chart: chordChart('Em | Em | Em | Em', 'classic', { bpm: 66, repeat: 3 }) },
        { t: 'play', key: 'play2', chart: chordChart('G | D | Em | C', 'classic', { bpm: 70, repeat: 3 }) },
      ],
    },
    {
      id: 'new-strums', icon: 'drums', patch: 'shield', minutes: 9,
      steps: [
        { t: 'read', key: 'read1', focus: 'pickups' },
        { t: 'play', key: 'play1', chart: chordChart('G | Em | C | D', 'upDown', { bpm: 66, repeat: 3 }) },
        { t: 'play', key: 'play2', chart: chordChart('Am | C | G | D', 'breath', { bpm: 72, repeat: 3 }) },
      ],
    },
    {
      id: 'one-minute', icon: 'hourglass', patch: 'diamond', minutes: 8,
      steps: [
        { t: 'read', key: 'read1' },
        { t: 'change', chords: ['C', 'G'], seconds: 60, goal: 24 },
        { t: 'change', chords: ['D', 'Em'], seconds: 60, goal: 24 },
      ],
    },
    {
      id: 'fingerpicking', icon: 'tuningFork', patch: 'pick', minutes: 9,
      steps: [
        { t: 'read', key: 'read1', chord: 'Am' },
        { t: 'play', key: 'play1', chart: riff('5:0 4:2:2 3:2:3 2:1:1 1:0 2:1:1 3:2:3 4:2:2 5:3:3 4:2:2 3:0 2:1:1 1:0 2:1:1 3:0 4:2:2', { bpm: 60, repeat: 3, drums: 'slow', tone: 'clean' }) },
        { t: 'play', key: 'play2', chart: riff('6:0 4:2:3 3:0 2:0 1:0 2:0 3:0 4:2:3 5:3:3 4:2:2 3:0 2:1:1 1:0 2:1:1 3:0 4:2:2 6:3:2 4:0 3:0 2:0 1:3:3 2:0 3:0 4:0 4:0 3:2:1 2:3:3 1:2:2 2:3:3 3:2:1 2:3:3 3:2:1', { bpm: 63, repeat: 2, drums: 'slow', tone: 'clean' }) },
      ],
    },
    {
      id: 'sevenths', icon: 'pedal', patch: 'circle', minutes: 9, teaches: ['E7', 'A7', 'D7'],
      steps: [
        { t: 'read', key: 'read1', chord: 'E7' },
        { t: 'chord', chord: 'E7' },
        { t: 'chord', chord: 'A7' },
        { t: 'chord', chord: 'D7' },
        { t: 'change', chords: ['E7', 'A7'], seconds: 60, goal: 22 },
        { t: 'play', key: 'play1', chart: chordChart('E7 | A7 | D7 | A7 | E7 | D7 | A7 | A7', 'down4', { bpm: 76, repeat: 2 }) },
      ],
    },
    {
      id: 'blues', icon: 'bar', patch: 'coffin', minutes: 12,
      steps: [
        { t: 'read', key: 'read1', chord: 'A7' },
        { t: 'play', key: 'play1', chart: chordChart('A7 | A7 | A7 | A7 | D7 | D7 | A7 | A7 | E7 | D7 | A7 | E7 | A7 | A7 | A7 | A7 | D7 | D7 | A7 | A7 | E7 | D7 | A7 | A7', 'down4', { bpm: 96 }) },
        { t: 'play', key: 'play2', chart: riff(bluesShuffle([[5, 4], [5, 4], [4, 3], [5, 4], [6, 5], [4, 3], [5, 4], [5, 4]]), { bpm: 84, repeat: 2, tone: 'crunch' }) },
      ],
    },
    {
      id: 'whole-song', icon: 'vinyl', patch: 'diamond', minutes: 10,
      steps: [
        { t: 'read', key: 'read1', chord: 'G' },
        { t: 'play', key: 'play1', chart: chordChart('G | D | C | G', 'classic', { bpm: 76, repeat: 3 }) },
        { t: 'play', key: 'play2', chart: chordChart(['Em | C | Em | C', 'Em | C | G | D | Em | C | G | D', 'C | G | D | Em | C | G | D | D', 'Em | C | G | D | Em | C | G | D', 'C | G | D | Em | C | G | D | Em'].join(' | '), 'classic', { bpm: 84 }) },
      ],
    },
    {
      id: 'show-club', icon: 'club', patch: 'banner', minutes: 12, show: true,
      steps: [
        { t: 'read', key: 'read1', chord: 'Fmaj7' },
        { t: 'chord', chord: 'Fmaj7' },
        { t: 'play', key: 'play1', chart: chordChart('Am | C | D | Fmaj7 | Am | C | E | E | Am | C | D | Fmaj7 | Am | E | Am | E', 'six', { bpm: 168, repeat: 2, tone: 'clean' }) },
      ],
    },
  ],
}
