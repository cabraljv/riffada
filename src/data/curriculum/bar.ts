import { chordChart } from '../../music/chart'
import type { Stage } from '../types'

export const bar: Stage = {
  id: 'bar', icon: 'bar', color: '#ffc629',
  lessons: [
    {
      id: 'em', icon: 'skull', patch: 'coffin', minutes: 6, teaches: ['Em'],
      steps: [
        { t: 'read', key: 'read1', chord: 'Em' },
        { t: 'chord', chord: 'Em' },
        { t: 'play', key: 'play1', chart: chordChart('Em | Em | Em | Em', 'whole', { bpm: 80, repeat: 2 }) },
      ],
    },
    {
      id: 'e-major', icon: 'bolt', patch: 'circle', minutes: 6, teaches: ['E'],
      steps: [
        { t: 'chord', chord: 'E' },
        { t: 'quiz', key: 'quiz1', answer: 0, chord: 'E' },
        { t: 'change', chords: ['Em', 'E'], seconds: 60, goal: 30 },
      ],
    },
    {
      id: 'am', icon: 'tape', patch: 'diamond', minutes: 7, teaches: ['Am'],
      steps: [
        { t: 'chord', chord: 'Am' },
        { t: 'change', chords: ['E', 'Am'], seconds: 60, goal: 24 },
        { t: 'play', key: 'play1', chart: chordChart('Am | Am | E | E', 'whole', { bpm: 76, repeat: 3 }) },
      ],
    },
    {
      id: 'downstrokes', icon: 'drums', patch: 'hexagon', minutes: 7,
      steps: [
        { t: 'read', key: 'read1', focus: 'pickups' },
        { t: 'play', key: 'play1', chart: chordChart('Em | Em | Am | Am', 'down4', { bpm: 72, repeat: 3 }) },
        { t: 'play', key: 'play2', chart: chordChart('Em | Em | E | E', 'down8', { bpm: 70, repeat: 3, drums: 'punk' }) },
      ],
    },
    {
      id: 'a-major', icon: 'pedal', patch: 'shield', minutes: 7, teaches: ['A'],
      steps: [
        { t: 'chord', chord: 'A' },
        { t: 'change', chords: ['E', 'A'], seconds: 60, goal: 22 },
      ],
    },
    {
      id: 'd-major', icon: 'star', patch: 'pick', minutes: 7, teaches: ['D'],
      steps: [
        { t: 'chord', chord: 'D' },
        { t: 'change', chords: ['A', 'D'], seconds: 60, goal: 22 },
        { t: 'play', key: 'play1', chart: chordChart('A | D | E | A', 'down4', { bpm: 72, repeat: 3 }) },
      ],
    },
    {
      id: 'eyes-off', icon: 'bolt', patch: 'diamond', minutes: 8,
      steps: [
        { t: 'read', key: 'read1', chord: 'D' },
        { t: 'change', chords: ['D', 'E'], seconds: 60, goal: 20 },
        { t: 'play', key: 'play1', chart: chordChart('A | A | D | D | E | D | A | A', 'down4', { bpm: 72, repeat: 2 }) },
      ],
    },
    {
      id: 'read-chord-sheet', icon: 'microphone', patch: 'circle', minutes: 8,
      steps: [
        { t: 'read', key: 'read1', chord: 'A' },
        { t: 'quiz', key: 'quiz1', answer: 1, chord: 'D' },
        { t: 'play', key: 'play1', chart: chordChart('A | D A | E | A E | A | D A | E | A', 'down4', { bpm: 66, repeat: 2 }) },
      ],
    },
    {
      id: 'show-bar', icon: 'bar', patch: 'banner', minutes: 10, show: true,
      steps: [
        { t: 'read', key: 'read1', chord: 'A' },
        { t: 'play', key: 'play1', chart: chordChart('Em | Em | A | A | Em | Em | A | A | A | D | E | E | A | D | E | A', 'down4', { bpm: 88, repeat: 2 }) },
      ],
    },
  ],
}
