import { t } from '../../i18n'
import { FLATS, mod12, pitch, relativeMinor, SCALES, scalePitches, SHARPS, spellScale, type ScaleId } from '../../music/scales'
import { choice, withShowcase, int, KEYS, pick, rootMidi, run } from './helpers'
import type { Theme } from './types'

const texts = () => t.theory.scales.lessons
/** In the order of the rotations of the major scale. */
const MODES: ScaleId[] = ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'minor', 'locrian']

export const scalesTheme: Theme = {
  id: 'scales', color: '#f0453a',
  lessons: [
    {
      id: 't-major', icon: 'star', patch: 'shield',
      cards: () => {
        const x = texts()['t-major'].cards
        return [
          { demo: { t: 'steps', scale: 'major', tonic: 'C' } },
          { demo: { t: 'steps', scale: 'major', tonic: 'F' }, listen: [{ name: x.second.listen[0], clip: [[65], [67], [69], [70], [], [69], [65]], step: 0.36 }, { name: x.second.listen[1], clip: [[65], [67], [69], [71], [], [69], [65]], step: 0.36 }] },
        ]
      },
      questions: {
        play: (r) => { const x = texts()['t-major'].questions.play; const k = pick(r, KEYS); return { t: 'keyboard', question: x.ask(k), target: scalePitches(pitch(k), 'major'), order: true, given: [pitch(k)], explain: x.explain(spellScale(k, 'major').join(' ')) } },
        recipe: () => { const x = texts()['t-major'].questions.recipe; const { tone, semitone } = x; return withShowcase({ t: 'build', question: x.ask, pieces: [tone, tone, tone, tone, tone, semitone, semitone], answer: [tone, tone, semitone, tone, tone, tone, semitone], explain: x.explain }, { clip: run(60, 'major'), step: 0.3 }) },
        'missing-note': (r) => { const x = texts()['t-major'].questions['missing-note']; const k = pick(r, KEYS); const s = spellScale(k, 'major'); const i = int(r, 2, 6); return withShowcase(choice(r, x.ask(k, s.map((n, j) => (j === i ? '__' : n)).join(' ')), s[i], [SHARPS[mod12(pitch(s[i]) + 1)], FLATS[mod12(pitch(s[i]) - 1)], SHARPS[mod12(pitch(s[i]) + 2)], FLATS[mod12(pitch(s[i]) - 2)]].filter((n) => pitch(n) !== pitch(s[i])), x.explain(s[i - 1], SCALES.major.steps[i - 1], s[i])), { clip: run(rootMidi(k), 'major'), step: 0.26 }) },
        spelling: (r) => { const x = texts()['t-major'].questions.spelling; const k = pick(r, ['F', 'B♭', 'E♭', 'D', 'A', 'E']); const s = spellScale(k, 'major'); const bad = s.map((n) => (n.length > 1 ? (n.includes('♭') ? SHARPS : FLATS)[pitch(n)] : n)); return withShowcase(choice(r, x.ask(k), s.join(' '), [bad.join(' '), spellScale(k, 'minor').join(' '), spellScale(k, 'mixolydian').join(' ')], x.explain), { clip: run(rootMidi(k), 'major'), step: 0.26 }) },
      },
    },
    {
      id: 't-minor', icon: 'skull', patch: 'coffin',
      cards: () => {
        const x = texts()['t-minor'].cards
        return [
          { demo: { t: 'steps', scale: 'minor', tonic: 'A', compare: ['minor', 'major'], mood: true }, listen: [{ name: x.first.listen[0], clip: [[45, 52, 57], [45], [45], [48, 55, 60], [48], [48], [41, 48, 53], [41], [41], [43, 50, 55], [43], [43]], step: 0.16, voice: 'metal', muted: true, drums: 'metal', beatLength: 0.48, scale: 'minor' }] },
          { demo: { t: 'home', scale: 'major', tonic: 'C', degrees: [0, 5] } },
        ]
      },
      questions: {
        relative: (r) => { const x = texts()['t-minor'].questions.relative; const k = pick(r, KEYS); const m = relativeMinor(k); return withShowcase(choice(r, x.ask(k), `${m}m`, KEYS.map((n) => `${relativeMinor(n)}m`), x.explain(k, m)), { clip: [...run(rootMidi(k), 'major'), [], ...run(rootMidi(k) - 3, 'minor')], step: 0.17 }) },
        play: (r) => { const x = texts()['t-minor'].questions.play; const k = pick(r, KEYS.slice(0, 6)); const m = relativeMinor(k); return { t: 'keyboard', question: x.ask(m), target: scalePitches(pitch(m), 'minor'), order: true, given: [pitch(m)], explain: x.explain(spellScale(m, 'minor').join(' '), k) } },
        recipe: () => { const x = texts()['t-minor'].questions.recipe; const { tone, semitone } = x; return withShowcase({ t: 'build', question: x.ask, pieces: [tone, tone, tone, tone, tone, semitone, semitone], answer: [tone, semitone, tone, tone, semitone, tone, tone], explain: x.explain }, { clip: run(57, 'minor'), step: 0.3 }) },
        listen: (r) => { const x = texts()['t-minor'].questions.listen; const id = pick(r, ['major', 'minor'] as const); return choice(r, x.ask, x[id], [x.major, x.minor], id === 'major' ? x.explainMajor : x.explainMinor, run(int(r, 55, 62), id)) },
      },
    },
    {
      id: 't-penta', icon: 'bolt', patch: 'pick',
      cards: () => {
        const x = texts()['t-penta'].cards
        return [
          { demo: { t: 'steps', scale: 'major', tonic: 'C', compare: ['major', 'penta-major'], mood: true }, listen: [{ name: x.first.listen[0], clip: run(57, 'penta-minor'), step: 0.3 }, { name: x.first.listen[1], clip: [[69], [72], [74], [72], [69], [67], [69], [], [67], [64], [67], [69], [], [], [], []], step: 0.2, voice: 'crunch', drums: 'rock', beatLength: 0.4 }] },
          { demo: { t: 'improv', piano: true, notes: [61, 63, 66, 68, 70, 73, 75], names: ['D♭', 'E♭', 'G♭', 'A♭', 'B♭', 'D♭', 'E♭'], base: [[39, 58, 63, 66], [37, 56, 61, 65], [47, 59, 63, 66], [37, 56, 61, 65]], band: { style: 'rock', beatLength: 0.5 } } },
        ]
      },
      questions: {
        'major-clock': (r) => { const x = texts()['t-penta'].questions['major-clock']; const k = pick(r, KEYS); return { t: 'clock', question: x.ask(k), target: scalePitches(pitch(k), 'penta-major'), given: [pitch(k)], explain: x.explain(spellScale(k, 'penta-major').join(' ')) } },
        'minor-play': (r) => { const x = texts()['t-penta'].questions['minor-play']; const k = pick(r, ['A', 'E', 'D', 'G', 'B']); return { t: 'keyboard', question: x.ask(k), target: scalePitches(pitch(k), 'penta-minor'), order: true, given: [pitch(k)], explain: x.explain(spellScale(k, 'penta-minor').join(' ')) } },
        'dropped-notes': (r) => { const x = texts()['t-penta'].questions['dropped-notes']; return withShowcase(choice(r, x.ask, x.right, x.wrong, x.explain), { clip: [...run(60, 'major'), [], ...run(60, 'penta-major')], step: 0.2 }) },
        recipe: (r) => { const x = texts()['t-penta'].questions.recipe; const s = SCALES['penta-minor'].steps; const p = pick(r, s.map((_, i) => i)); return withShowcase({ t: 'number', question: x.ask(s.map((n, i) => (i === p ? '_' : n)).join(' ')), answer: s[p], explain: x.explain(s.join(' + ')) }, { clip: run(57, 'penta-minor'), step: 0.3, voice: 'crunch' }) },
      },
    },
    {
      id: 't-modes', icon: 'rust', patch: 'hexagon',
      cards: () => {
        const x = texts()['t-modes'].cards
        return [
          { demo: { t: 'home', scale: 'major', tonic: 'C', degrees: [0, 1, 2, 3, 4, 5, 6] } },
          { demo: { t: 'steps', scale: 'major', tonic: 'A', compare: ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'minor', 'locrian'], mood: true }, listen: [{ name: x.second.listen[0], clip: [[45], [45], [46, 53, 58], [45], [45], [48, 55, 60], [46, 53, 58], [45, 52, 57]], step: 0.2, voice: 'metal', muted: true, drums: 'metal', beatLength: 0.4, scale: 'phrygian' }, { name: x.second.listen[1], clip: [[57], [60], [62], [64], [66], [64], [62], [60], [57]], step: 0.24, voice: 'crunch', drums: 'rock', beatLength: 0.48, scale: 'dorian' }, { name: x.second.listen[2], clip: [[45], [57], [55], [57], [45], [61], [62], [61], [57]], step: 0.24, voice: 'crunch', drums: 'rock', beatLength: 0.48, scale: 'mixolydian' }, { name: x.second.listen[3], clip: [[57], [61], [63], [64], [68], [64], [63], [61], [57]], step: 0.3, voice: 'clean', drums: 'slow', beatLength: 0.6, scale: 'lydian' }] },
        ]
      },
      questions: {
        steps: (r) => { const x = texts()['t-modes'].questions.steps; const k = int(r, 1, 6); const p = SCALES.major.steps; return withShowcase(choice(r, x.ask([...p.slice(k), ...p.slice(0, k)].join(' ')), x.names[k], x.names, x.explain(k + 1, x.names[k])), { clip: run(57, MODES[k]), step: 0.26 }) },
        rotate: (r) => { const x = texts()['t-modes'].questions.rotate; const k = int(r, 1, 6); const p = SCALES.major.steps.map(String); const turned = [...p.slice(k), ...p.slice(0, k)]; return withShowcase({ t: 'build', question: x.ask(k), pieces: [...p].sort(), answer: turned, explain: x.explain(k, turned.join(' ')) }, { clip: run(57, MODES[k]), step: 0.26 }) },
        listen: (r) => { const x = texts()['t-modes'].questions.listen; const ids = ['phrygian', 'lydian', 'major', 'minor'] as const; const id = pick(r, ids); return choice(r, x.ask, t.music.scales[id].name, ids.map((i) => t.music.scales[i].name), x.explain[id], run(int(r, 55, 60), id)) },
      },
    },
  ],
}
