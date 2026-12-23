import { riff } from '../../music/chart'
import type { Stage } from '../types'

export const festival: Stage = {
  id: 'festival', icon: 'festival', color: '#ff5b8a',
  lessons: [
    {
      id: 'alternate', icon: 'bolt', patch: 'shield', minutes: 9,
      steps: [
        { t: 'read', key: 'read1', focus: 'pickups' },
        { t: 'play', key: 'play1', chart: riff('6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:3.*0.25 6:3.*0.25 6:3.*0.25 6:3.*0.25 6:2.*0.25 6:2.*0.25 6:2.*0.25 6:2.*0.25', { bpm: 72, repeat: 4, drums: 'metal' }) },
      ],
    },
    {
      id: 'tapping', icon: 'horns', patch: 'pick', minutes: 9,
      steps: [
        { t: 'read', key: 'read1', focus: 'neck', marks: '2:5:1 2:8:4 2:12:2' },
        { t: 'play', key: 'play1', chart: riff('2:12:2t 2:5:1p 2:8:4h 2:12:2t 2:5:1p 2:8:4h 2:12:2t 2:5:1p 2:13:2t 2:5:1p 2:8:4h 2:13:2t 2:5:1p 2:8:4h 2:13:2t 2:5:1p', { bpm: 72, repeat: 3, drums: 'rock' }) },
      ],
    },
    {
      id: 'own-riff', icon: 'tape', patch: 'diamond', minutes: 10,
      steps: [
        { t: 'read', key: 'read1' },
        { t: 'play', key: 'play1', chart: riff('6:0. 6:0. 5:2 6:0. 6:0. 5:0 6:3 r 6:0. 6:0. 5:2 6:0. 6:0. 5:0 6:3 r 6:0. 6:0. 5:2 6:0. 6:0. 5:0 6:3 r 6:0. 6:0. 5:1 5:0 6:3 6:2 6:0*1', { bpm: 96, repeat: 2, drums: 'metal' }) },
      ],
    },
    {
      id: 'show-festival', icon: 'festival', patch: 'banner', minutes: 15, show: true,
      steps: [
        { t: 'read', key: 'read1', focus: 'hand', marks: '1:0 2:1:1 2:3:3 3:2:2' },
        { t: 'play', key: 'play1', chart: riff('1:0*1 2:0 2:1 2:3*1 2:1 2:0 3:2*1 3:2 2:1 1:0*1 2:3 2:1 2:0*1.5 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*2 r 2:3*1 1:1 1:5:4*1 1:3 1:1 1:0*1.5 2:1 1:0*1 2:3 2:1 2:0*1 2:0 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*1 r*1', { bpm: 120, repeat: 2, drums: 'metal' }) },
      ],
    },
  ],
}
