import { chordChart, riff } from '../../music/chart'
import type { Stage } from '../types'

export const arena: Stage = {
  id: 'arena', icon: 'arena', color: '#ff8a2a',
  lessons: [
    {
      id: 'mini-barre', icon: 'rust', patch: 'circle', minutes: 9, teaches: ['Dm7'],
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '2:3:1 1:3:1 2:5:1 1:5:1 2:7:1 1:7:1' },
        { t: 'play', key: 'play1', chart: riff('2:5:1*1 1:5:1*1 2:5:1+1:5:1*2 2:7:1*1 1:7:1*1 2:7:1+1:7:1*2 2:5:1*1 1:5:1*1 2:5:1+1:5:1*2 2:3:1*1 1:3:1*1 2:3:1+1:3:1*2', { bpm: 72, repeat: 2, drums: 'slow', tone: 'crunch' }) },
        { t: 'play', key: 'play2', chart: riff('3:5:1+2:5:1+1:5:1*2 r*2 3:7:1+2:7:1+1:7:1*2 r*2 3:5:1+2:5:1+1:5:1*2 r*2 3:3:1+2:3:1+1:3:1*4', { bpm: 72, repeat: 2, drums: 'slow', tone: 'crunch' }) },
        { t: 'chord', chord: 'Dm7' },
        { t: 'play', key: 'play3', chart: chordChart('Dm7 | G | C | Am', 'down4', { bpm: 69, repeat: 3, tone: 'clean' }) },
      ],
    },
    {
      id: 'barre', icon: 'padlock', patch: 'shield', minutes: 10, teaches: ['F'],
      steps: [
        { t: 'read', key: 'read1', chord: 'F' },
        { t: 'chord', chord: 'F' },
        { t: 'change', chords: ['C', 'F'], seconds: 60, goal: 14 },
      ],
    },
    {
      id: 'movable-barre', icon: 'van', patch: 'hexagon', minutes: 9, teaches: ['F#m', 'Gm', 'Bm'],
      steps: [
        { t: 'read', key: 'read1', chord: 'Bm' },
        { t: 'chord', chord: 'Bm' },
        { t: 'play', key: 'play1', chart: chordChart('Bm | G | D | A', 'classic', { bpm: 68, repeat: 3 }) },
      ],
    },
    {
      id: 'pentatonic', icon: 'neck', patch: 'diamond', minutes: 9,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '6:5:1 6:8:4 5:5:1 5:7:3 4:5:1 4:7:3 3:5:1 3:7:3 2:5:1 2:8:4 1:5:1 1:8:4' },
        { t: 'play', key: 'play1', chart: riff('6:5 6:8 5:5 5:7:3 4:5 4:7:3 3:5 3:7:3 2:5 2:8 1:5 1:8 1:8 1:5 2:8 2:5 3:7:3 3:5 4:7:3 4:5 5:7:3 5:5 6:8 6:5', { bpm: 66, repeat: 2, pos: 5, tone: 'crunch', drums: 'slow' }) },
      ],
    },
    {
      id: 'phrases', icon: 'tape', patch: 'pick', minutes: 9,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '4:7:3 1:5:1' },
        { t: 'play', key: 'play1', chart: riff('3:5 3:7 2:5*1 3:7 3:5 3:7*1 3:5 3:7 2:5*1 3:7 3:5 4:7*1', { bpm: 66, repeat: 4, pos: 5, tone: 'crunch' }) },
        { t: 'play', key: 'play2', chart: riff('4:5 4:7 3:5*1 4:7 3:5 3:7*1 3:5 3:7 2:5*1 3:7 2:5 2:8*1 1:5*1 2:8 2:5 3:7*1 3:5*1 4:7v*3 r*1', { bpm: 69, repeat: 2, pos: 5, tone: 'crunch' }) },
      ],
    },
    {
      id: 'bend', icon: 'microphone', patch: 'circle', minutes: 8,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '3:7:3' },
        { t: 'play', key: 'play1', chart: riff('3:9:4*1 3:7:3b*2 r*1 3:9:4*1 3:7:3b*2 3:5:1*1 4:7:3v*3 r*1', { bpm: 66, repeat: 3, pos: 5, tone: 'crunch', drums: 'slow' }) },
      ],
    },
    {
      id: 'improv', icon: 'star', patch: 'hexagon', minutes: 10,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '4:5:1 4:7:3 3:5:1 3:7:3 2:5:1 2:8:4 1:5:1 1:8:4' },
        { t: 'play', key: 'play1', chart: riff('4:7 3:5 3:7*1 3:5 4:7 4:5*1 r*4 3:5 3:7 2:5*1 3:7 3:5 4:7*1 r*4 2:5 2:8 1:5*1 2:8 2:5 3:7*1 r*4 3:7 3:5 4:7*1 4:5*1 4:7*1 r*4 4:7v*4', { bpm: 72, pos: 5, tone: 'crunch' }) },
        { t: 'play', key: 'play2', chart: riff('3:7 3:5 4:7*1 3:5*1 3:7*1 2:5 3:7 3:5*1 4:7v*2 r*8 1:5 2:8 2:5*1 3:7*1 2:5*1 3:7 3:5 4:7*1 4:7v*2 r*8 4:7v*4', { bpm: 76, pos: 5, tone: 'crunch' }) },
        { t: 'play', key: 'play3', chart: chordChart('Am | F | C | G', 'down4', { bpm: 76, repeat: 4, tone: 'clean' }) },
      ],
    },
    {
      id: 'show-arena', icon: 'arena', patch: 'banner', minutes: 12, show: true,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '4:7:3 3:5:1 3:7:3 2:5:1 2:8:4 1:5:1' },
        { t: 'play', key: 'play1', chart: riff('4:7:3 3:5 3:7:3b*2 3:5 4:7:3 | 4:5 4:7:3v*3 r | 2:5 2:8 1:5*1 2:8 2:5 3:7:3 3:5 | 3:7:3b*1.5 3:5 4:7:3v*2', { bpm: 72, repeat: 2, pos: 5, tone: 'metal' }) },
      ],
    },
  ],
}
