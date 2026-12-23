import { t } from '../../i18n'
import { mod12, pitch, scalePitches, SHARPS, spellScale } from '../../music/scales'
import { blockChord, voiceLed, choice, rhythmClip, int, pick, shuffle } from './helpers'
import type { Theme } from './types'

const texts = () => t.theory.ear.lessons
const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1)

export const earTheme: Theme = {
  id: 'ear', color: '#a4cf3b',
  lessons: [
    {
      id: 't-hear-leaps', icon: 'headphones', patch: 'shield',
      cards: () => {
        const x = texts()['t-hear-leaps'].cards
        return [
          { demo: { t: 'melody' }, listen: [{ name: x.first.listen[0], clip: [[60], [64], [67], [64], [60]], step: 0.55 }, { name: x.first.listen[1], clip: [[67], [64], [60], [64], [67]], step: 0.55 }, { name: x.first.listen[2], clip: [[60], [62], [60], [67], [60]], step: 0.55 }] },
          { demo: { t: 'melody' }, listen: [{ name: x.second.listen[0], clip: rhythmClip([0.5, 1, 0.5, 0.75, 0.25, 0.5], [57, 60, 62, 64, 65, 64]), step: 0.15 }, { name: x.second.listen[1], clip: rhythmClip([0.5, 0.5, 0.5, 1.5], [60, 64, 65, 67]), step: 0.15 }, { name: x.second.listen[2], clip: rhythmClip([1, 0.75, 0.25, 1], [60, 65, 65, 65]), step: 0.15 }, { name: x.second.listen[3], clip: rhythmClip([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1], [60, 60, 67, 67, 69, 69, 67]), step: 0.17 }] },
        ]
      },
      questions: {
        leap: (r) => { const x = texts()['t-hear-leaps'].questions.leap; const set = pick(r, [[3, 5, 7], [4, 5, 7], [3, 4, 7], [5, 7, 12], [4, 7, 12], [3, 4, 5, 7]]); const n = pick(r, set); const a = int(r, 54, 65); return choice(r, x.ask, capitalize(t.music.intervals[n]), set.map((s) => capitalize(t.music.intervals[s])), x.explain(n), [[a], [a + n]]) },
        imitate: (r) => { const x = texts()['t-hear-leaps'].questions.imitate; const k = pick(r, [0, 2, 5, 7]); const s = shuffle(r, scalePitches(k, 'penta-major')).slice(0, 3); return { t: 'keyboard', question: x.ask, target: s, order: true, given: [s[0]], listen: s.map((p) => [60 + p]), explain: x.explain(s.map((p) => SHARPS[p]).join(' ')) } },
        bigger: (r) => { const x = texts()['t-hear-leaps'].questions.bigger; const a = int(r, 1, 7); const b = pick(r, [a + 2, a + 3, a + 4]); const first = r() < 0.5; const [one, two] = first ? [b, a] : [a, b]; const m = int(r, 55, 62); return choice(r, x.ask, first ? x.first : x.second, [x.first, x.second], x.explain(one, two), [[m], [m + one], [], [m], [m + two]]) },
        contour: (r) => { const x = texts()['t-hear-leaps'].questions.contour; const m = int(r, 58, 64); const [a, b] = [int(r, 2, 6), int(r, 2, 6)]; const [name, d1, d2] = pick(r, [[x.upUp, a, a + b], [x.downDown, -a, -a - b], [x.upDown, a, a - b], [x.downUp, -a, b - a]] as [string, number, number][]); return choice(r, x.ask, name, [x.upUp, x.downDown, x.upDown, x.downUp], x.explain, [[m], [m + d1], [m + d2]]) },
      },
    },
    {
      id: 't-hear-chords', icon: 'microphone', patch: 'hexagon',
      cards: () => {
        const x = texts()['t-hear-chords'].cards
        return [
          { demo: { t: 'voices', bass: true }, listen: [{ name: 'C F G Am', names: ['C', 'F', 'G', 'Am'], clip: voiceLed([0, 3, 4, 5]), step: 0.8 }, { name: 'Am F C G', names: ['Am', 'F', 'C', 'G'], clip: voiceLed([5, 3, 0, 4]), step: 0.8 }] },
          { demo: { t: 'voices', bass: true }, listen: [{ name: x.second.listen[0], names: ['F', 'G', 'Am', 'F', 'G', 'C'], clip: voiceLed([3, 4, 5, 3, 4, 0]), step: 0.7, band: { beats: 2 } }] },
        ]
      },
      questions: {
        'second-chord': (r) => { const x = texts()['t-hear-chords'].questions['second-chord']; const [k, s] = pick(r, [['C', 0], ['D', 2], ['G', -5]] as [string, number][]); const scale = spellScale(k, 'major'); const chords = { 3: scale[3], 4: scale[4], 5: `${scale[5]}m` }; const i = pick(r, [3, 4, 5] as const); return choice(r, x.ask(k), chords[i], Object.values(chords), x.explain[i], voiceLed([0, i], s), 0.8) },
        intruder: (r) => { const x = texts()['t-hear-chords'].questions.intruder; const m = int(r, 55, 60); const i = int(r, 0, 2); return choice(r, x.ask, x.options[i], x.options, x.explain, [0, 5, 7].map((d, j) => blockChord(m + d, j === i ? 'm' : '')), 0.9) },
        bass: (r) => { const x = texts()['t-hear-chords'].questions.bass; const g = shuffle(r, [3, 4, 5]).slice(0, 2); const target = [0, ...g].map((i) => pitch(spellScale('C', 'major')[i])); return { t: 'keyboard', question: x.ask, target, order: true, given: [0], listen: voiceLed([0, ...g]), explain: x.explain(target.map((p) => SHARPS[mod12(p)]).join(' ')) } },
        loop: (r) => { const x = texts()['t-hear-chords'].questions.loop; const g = pick(r, [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 0]]); const name = (degrees: number[]) => degrees.map((i) => ['C', 'Dm', 'Em', 'F', 'G', 'Am'][i]).join(' '); return choice(r, x.ask, name(g), [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 0]].map(name), x.explain[g[1] as 3 | 4 | 5], voiceLed(g), 0.8) },
      },
    },
  ],
}
