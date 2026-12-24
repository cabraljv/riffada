import { riff } from '../../music/chart'
import type { Stage } from '../types'

export const garage: Stage = {
  id: 'garage', icon: 'garage', color: '#2cc5a5',
  lessons: [
    {
      id: 'meet-guitar', icon: 'guitar', patch: 'shield', minutes: 4,
      steps: [
        { t: 'parts' },
        { t: 'quiz', key: 'quiz1', answer: 0 },
        { t: 'quiz', key: 'quiz2', answer: 0 },
      ],
    },
    {
      id: 'tune', icon: 'tuner', patch: 'circle', minutes: 5,
      steps: [
        { t: 'read', key: 'read1', focus: 'head' },
        { t: 'tune' },
        { t: 'quiz', key: 'quiz1', answer: 0 },
      ],
    },
    {
      id: 'posture', icon: 'pick', patch: 'pick', minutes: 6,
      steps: [
        { t: 'read', key: 'read1', focus: 'eyes' },
        { t: 'read', key: 'read2', focus: 'pickups' },
        { t: 'read', key: 'read3', focus: 'hand', marks: '5:3:3' },
        { t: 'play', key: 'play1', chart: riff('6:0*1 6:0*1 6:0*1 6:0*1', { bpm: 70, repeat: 4, drums: 'slow', tone: 'crunch' }) },
      ],
    },
    {
      id: 'fretboard-map', icon: 'neck', patch: 'diamond', minutes: 6,
      steps: [
        { t: 'hand' },
        { t: 'read', key: 'read1', focus: 'hand', marks: '6:3:3 5:2:2 1:3:4' },
        { t: 'find', targets: [{ string: 0, fret: 3 }, { string: 1, fret: 2 }, { string: 4, fret: 1 }, { string: 2, fret: 2 }, { string: 5, fret: 3 }] },
      ],
    },
    {
      id: 'spider', icon: 'spider', patch: 'hexagon', minutes: 8,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '6:1:1 6:2:2 6:3:3 6:4:4' },
        { t: 'play', key: 'play1', chart: riff('6:1*1 6:2*1 6:3*1 6:4*1 5:1*1 5:2*1 5:3*1 5:4*1 4:1*1 4:2*1 4:3*1 4:4*1 3:1*1 3:2*1 3:3*1 3:4*1 2:1*1 2:2*1 2:3*1 2:4*1 1:1*1 1:2*1 1:3*1 1:4*1', { bpm: 60, drums: 'slow', tone: 'clean' }) },
      ],
    },
    {
      id: 'read-tab', icon: 'tape', patch: 'shield', minutes: 8,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '5:3:3 4:2:2 4:3:3' },
        { t: 'quiz', key: 'quiz1', answer: 1 },
        { t: 'play', key: 'play1', chart: riff('5:3*1 4:0*1 4:2*1 5:3*1 5:3*1 4:0*1 4:2*1 5:3*1 4:2*1 4:3*1 3:0*2 4:2*1 4:3*1 3:0*2 3:0 3:2 3:0 4:3 4:2*1 5:3*1 3:0 3:2 3:0 4:3 4:2*1 5:3*1 5:3*1 6:3*1 5:3*2 5:3*1 6:3*1 5:3*2', { bpm: 80, drums: 'slow', tone: 'clean' }) },
      ],
    },
    {
      id: 'metronome', icon: 'clock', patch: 'diamond', minutes: 8,
      steps: [
        { t: 'read', key: 'read1', focus: 'pickups' },
        { t: 'play', key: 'play1', chart: riff('6:0*1 6:0*1 6:0*1 6:0*1 5:0*1 5:0*1 5:0*1 5:0*1', { bpm: 70, repeat: 3, drums: 'none', tone: 'crunch' }) },
        { t: 'play', key: 'play2', chart: riff('6:0 6:0 6:0 6:0 6:0 6:0 6:0 6:0 5:0 5:0 5:0 5:0 5:0 5:0 5:0 5:0', { bpm: 66, repeat: 3, drums: 'none', tone: 'crunch' }) },
        { t: 'play', key: 'play3', chart: riff('6:0*1 6:0*1 r*2 6:0*1 r*1 6:0*1 r*1', { bpm: 72, repeat: 4, drums: 'none', tone: 'crunch' }) },
      ],
    },
    {
      id: 'mute-strings', icon: 'headphones', patch: 'coffin', minutes: 7,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '4:2:1' },
        { t: 'play', key: 'play1', chart: riff('5:3*1 r*1 5:3*1 r*1 5:2*1 r*1 5:2*1 r*1', { bpm: 76, repeat: 3, tone: 'crunch' }) },
        { t: 'play', key: 'play2', chart: riff('6:3*1 4:2*1 5:2*1 3:0*1 6:0*1 4:2*1 5:3*1 4:0*1', { bpm: 66, repeat: 3, drums: 'slow', tone: 'crunch' }) },
      ],
    },
    {
      id: 'how-to-practice', icon: 'metronome', patch: 'circle', minutes: 5,
      steps: [
        { t: 'read', key: 'read1' },
        { t: 'read', key: 'read2' },
        { t: 'read', key: 'read3' },
        { t: 'quiz', key: 'quiz1', answer: 1 },
      ],
    },
    {
      id: 'show-garage', icon: 'garage', patch: 'banner', minutes: 8, show: true,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '6:2:1 6:3:2 6:5:4' },
        { t: 'play', key: 'play1', chart: riff('6:0 6:0 6:3*1 6:0 6:0 6:5*1 6:0 6:0 6:3*1 6:2*1 6:0*1', { bpm: 84, repeat: 4, pos: 2, drums: 'rock' }) },
      ],
    },
  ],
}
