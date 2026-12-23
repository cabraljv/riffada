import { t } from '../../i18n'
import { FLATS, mod12, SHARPS } from '../../music/scales'
import { both, choice, withShowcase, hz, int, pick, run } from './helpers'
import type { Theme } from './types'

const texts = () => t.theory.notes.lessons
/** The white keys, from C. */
const WHITE = [0, 2, 4, 5, 7, 9, 11]

export const notesTheme: Theme = {
  id: 'notes', color: '#2cc5a5',
  lessons: [
    {
      id: 't-twelve', icon: 'piano', patch: 'shield',
      cards: () => {
        const x = texts()['t-twelve'].cards
        return [
          { demo: { t: 'piano', notes: WHITE }, listen: [{ name: x.first.listen[0], clip: run(60, 'major'), step: 0.34 }, { name: x.first.listen[1], clip: Array.from({ length: 13 }, (_, i) => [60 + i]), step: 0.22 }, { name: x.first.listen[2], clip: [[60], [61], [62], [], [62], [61], [60]], step: 0.45 }] },
          { demo: { t: 'piano', notes: [4, 5, 11, 0] }, listen: [{ name: x.second.listen[0], clip: [[64], [65], [64], [65]], step: 0.36 }, { name: x.second.listen[1], clip: [[71], [72], [71], [72]], step: 0.36 }, { name: x.second.listen[2], clip: [[60], [61], [62], [61], [60]], step: 0.36 }, { name: x.second.listen[3], clip: [[40], [40], [40, 47, 52], [40], [40], [41, 48, 53], [], [40, 47, 52]], step: 0.2, voice: 'metal', muted: true, drums: 'metal', beatLength: 0.4 }] },
        ]
      },
      questions: {
        key: (r) => { const x = texts()['t-twelve'].questions.key; const p = int(r, 0, 11); const name = r() < 0.5 ? SHARPS[p] : FLATS[p]; return { t: 'keyboard', question: x.ask(name), target: [p], order: false, explain: x.explain(both(p)) } },
        enharmonic: (r) => { const x = texts()['t-twelve'].questions.enharmonic; const p = pick(r, [1, 3, 6, 8, 10]); return withShowcase(choice(r, x.ask(SHARPS[p]), FLATS[p], [1, 3, 6, 8, 10].map((n) => FLATS[n]), x.explain(SHARPS[p], SHARPS[p - 1], FLATS[p], SHARPS[mod12(p + 1)])), [[59 + p], [60 + p], [61 + p], [60 + p]]) },
        'no-black-key': (r) => { const x = texts()['t-twelve'].questions['no-black-key']; return withShowcase(choice(r, x.ask, pick(r, x.right), x.wrong, x.explain), [[64], [65], [], [71], [72]]) },
        letter: (r) => { const x = texts()['t-twelve'].questions.letter; const p = pick(r, WHITE); return withShowcase(choice(r, x.ask(x.names[WHITE.indexOf(p)]), SHARPS[p], ['C', 'D', 'E', 'F', 'G', 'A', 'B'], x.explain), [[60 + p]]) },
      },
    },
    {
      id: 't-octave', icon: 'tuningFork', patch: 'circle',
      cards: () => {
        const x = texts()['t-octave'].cards
        return [
          { demo: { t: 'wave' }, listen: [{ name: x.first.listen[0], clip: [[57], [69], [57, 69], []], step: 0.7 }, { name: '110, 220, 440, 880', clip: [[45], [57], [69], [81]], step: 0.6 }] },
          { demo: { t: 'semitones' } },
        ]
      },
      questions: {
        'octave-hz': (r) => { const x = texts()['t-octave'].questions['octave-hz']; const f = pick(r, [110, 220, 440, 330, 262, 196]); const up = r() < 0.5; const to = up ? f * 2 : f / 2; return withShowcase({ t: 'number', question: up ? x.askUp(f) : x.askDown(f), answer: to, suffix: 'Hz', explain: up ? x.explainUp(f, to) : x.explainDown(f, to) }, [[hz(f)], [hz(to)], [hz(f), hz(to)]]) },
        'up-octaves': (r) => { const x = texts()['t-octave'].questions['up-octaves']; const k = int(r, 2, 4); return withShowcase({ t: 'number', question: x.ask(k), answer: 110 * 2 ** k, suffix: 'Hz', explain: x.explain(k, 110 * 2 ** k) }, Array.from({ length: k + 1 }, (_, i) => [45 + 12 * i])) },
        'twelfth-root': (r) => { const x = texts()['t-octave'].questions['twelfth-root']; return withShowcase(choice(r, x.ask, x.right, x.wrong, x.explain), { clip: Array.from({ length: 13 }, (_, i) => [57 + i]), step: 0.18 }) },
        'hear-higher': (r) => { const x = texts()['t-octave'].questions['hear-higher']; const a = int(r, 52, 70); const d = pick(r, [-9, -7, -5, 4, 7, 9]); return choice(r, x.ask, d > 0 ? x.higher : x.lower, [x.higher, x.lower, x.same], d > 0 ? x.explainHigher : x.explainLower, [[a], [a + d]]) },
        'hear-octave': (r) => { const x = texts()['t-octave'].questions['hear-octave']; const a = int(r, 50, 62); const oct = r() < 0.5; const b = a + (oct ? 12 : pick(r, [10, 11, 13, 9])); return choice(r, x.ask, oct ? x.yes : x.no, [x.yes, x.no], oct ? x.explainYes : x.explainNo(b - a), [[a], [b], [a, b]]) },
      },
    },
  ],
}
