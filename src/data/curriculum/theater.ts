import { chordChart, riff } from '../../music/chart'
import type { Stage } from '../types'

export const theater: Stage = {
  id: 'theater', icon: 'theater', color: '#f0453a',
  lessons: [
    {
      id: 'open-power', icon: 'amp', patch: 'shield', minutes: 7, teaches: ['E5', 'A5', 'D5'],
      steps: [
        { t: 'read', key: 'read1', chord: 'E5' },
        { t: 'chord', chord: 'E5' },
        { t: 'chord', chord: 'A5' },
        { t: 'play', key: 'play1', chart: chordChart('E5 | E5 | A5 | D5', 'down8', { bpm: 88, repeat: 3, tone: 'metal' }) },
      ],
    },
    {
      id: 'movable-power', icon: 'van', patch: 'hexagon', minutes: 8, teaches: ['F5', 'G5', 'C5', 'B5'],
      steps: [
        { t: 'read', key: 'read1', chord: 'G5' },
        { t: 'chord', chord: 'G5' },
        { t: 'change', chords: ['G5', 'C5'], seconds: 60, goal: 28 },
        { t: 'play', key: 'play1', chart: chordChart('G5 | C5 | F5 | C5', 'down8', { bpm: 96, repeat: 3, tone: 'metal', drums: 'punk' }) },
      ],
    },
    {
      id: 'palm-mute', icon: 'pedal', patch: 'circle', minutes: 8,
      steps: [
        { t: 'read', key: 'read1', focus: 'bridge' },
        { t: 'play', key: 'play1', chart: riff('6:0. 6:0. 6:0. 6:0. 6:0+5:2+4:2*2 6:0. 6:0. 6:0. 6:0. 6:3:1+5:5:3+4:5:4*2', { bpm: 84, repeat: 4, drums: 'metal' }) },
      ],
    },
    {
      id: 'accent-riff', icon: 'skull', patch: 'shield', minutes: 9,
      steps: [
        { t: 'read', key: 'read1', focus: 'bridge' },
        { t: 'play', key: 'play1', chart: riff('6:0+5:2:1+4:2:2 6:0. 6:0. 6:0+5:2:1+4:2:2 6:0. 6:0. 6:0+5:2:1+4:2:2 6:0.', { bpm: 76, repeat: 6, drums: 'metal' }) },
        { t: 'play', key: 'play2', chart: riff('6:3:1+5:5:3+4:5:4 6:0. 6:0. 6:5:1+5:7:3+4:7:4 6:0. 6:0. 6:3:1+5:5:3+4:5:4 6:0. 6:3:1+5:5:3+4:5:4 6:0. 6:0. 6:2:1+5:4:3+4:4:4 6:0. 6:0. 6:0+5:2:1+4:2:2*1', { bpm: 80, repeat: 4, drums: 'metal' }) },
      ],
    },
    {
      id: 'gallop', icon: 'bolt', patch: 'diamond', minutes: 8,
      steps: [
        { t: 'read', key: 'read1', focus: 'pickups' },
        { t: 'play', key: 'play1', chart: riff('6:0. 6:0.*0.25 6:0.*0.25 6:0. 6:0.*0.25 6:0.*0.25 6:0. 6:0.*0.25 6:0.*0.25 6:0. 6:0.*0.25 6:0.*0.25', { bpm: 70, repeat: 4, drums: 'metal' }) },
        { t: 'play', key: 'play2', chart: chordChart('E5 | E5 | G5 | A5', 'gallop', { bpm: 72, repeat: 3, tone: 'metal', drums: 'metal' }) },
      ],
    },
    {
      id: 'legato', icon: 'cable', patch: 'pick', minutes: 7,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '3:2:1 3:4:3' },
        { t: 'play', key: 'play1', chart: riff('3:0 3:2h 3:4h 3:2p 3:0p*1 r*1 2:0 2:1h 2:3h 2:1p 2:0p*1 r*1', { bpm: 66, repeat: 3, tone: 'crunch', drums: 'slow' }) },
      ],
    },
    {
      id: 'slide', icon: 'van', patch: 'diamond', minutes: 7,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '4:5:3 4:7:3' },
        { t: 'play', key: 'play1', chart: riff('4:5:3*1 4:7:3s*1 4:7:3*1 4:5:3s*1 3:5:3*1 3:7:3s*1 3:7:3*1 3:5:3s*1', { bpm: 72, repeat: 3, tone: 'crunch', drums: 'slow' }) },
        { t: 'play', key: 'play2', chart: riff('6:3:1+5:5:3+4:5:4*1 6:5:1+5:7:3+4:7:4s*1 6:0. 6:0. 6:0. 6:0. 6:5:1+5:7:3+4:7:4*1 6:3:1+5:5:3+4:5:4s*1 6:0. 6:0. 6:0*1', { bpm: 80, repeat: 4 }) },
      ],
    },
    {
      id: 'show-theater', icon: 'theater', patch: 'banner', minutes: 12, show: true,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '6:2:2 6:3:3 5:2:2 4:2:2' },
        { t: 'play', key: 'play1', chart: riff('6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2*1 5:1. 6:2. 5:1*1 5:0. 6:1. 5:0*1 6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2. 4:2 4:0 5:2 6:3 5:2 4:0*2', { bpm: 92, repeat: 3, drums: 'metal' }) },
      ],
    },
  ],
}
