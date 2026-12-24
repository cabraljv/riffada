import { t } from '../../i18n'
import { FLATS, mod12, orbit, pitch, SHARPS } from '../../music/scales'
import { midiOf, both, choice, withShowcase, hz, int, pick } from './helpers'
import type { Theme } from './types'

const texts = () => t.theory.distances.lessons

export const distancesTheme: Theme = {
  id: 'distances', color: '#ffc629',
  lessons: [
    {
      id: 't-steps', icon: 'neck', patch: 'diamond',
      cards: () => {
        const x = texts()['t-steps'].cards
        return [
          { demo: { t: 'piano', notes: [0, 2, 4, 5] }, listen: [{ name: x.first.listen[0], clip: [[64], [65], [64], [65]], step: 0.4 }, { name: x.first.listen[1], clip: [[60], [62], [60], [62]], step: 0.4 }] },
          { demo: { t: 'frets' }, listen: [{ name: x.second.listen[0], clip: [[40], [40], [41, 48, 53], [40], [40], [41, 48, 53], [40], [40]], step: 0.2, voice: 'metal', muted: true, drums: 'metal', beatLength: 0.4 }, { name: x.second.listen[1], clip: [[40], [40], [42, 49, 54], [40], [40], [42, 49, 54], [40], [40]], step: 0.2, voice: 'metal', muted: true, drums: 'metal', beatLength: 0.4 }] },
        ]
      },
      questions: {
        'up-semitones': (r) => { const x = texts()['t-steps'].questions['up-semitones']; const a = int(r, 0, 11); const n = pick(r, [1, 2, 2, 3, 4]); return { t: 'keyboard', question: x.ask(n, SHARPS[a]), target: [mod12(a + n)], order: false, given: [a], explain: x.explain(n, SHARPS[a], both(mod12(a + n))) } },
        'down-tones': (r) => { const x = texts()['t-steps'].questions['down-tones']; const a = int(r, 0, 11); const n = int(r, 1, 3); return { t: 'keyboard', question: x.ask(n, FLATS[a]), target: [mod12(a - 2 * n)], order: false, given: [a], explain: x.explain(n, both(mod12(a - 2 * n))) } },
        naturals: (r) => { const x = texts()['t-steps'].questions.naturals; const i = int(r, 0, 6); const w = ['C', 'D', 'E', 'F', 'G', 'A', 'B']; const d = mod12(pitch(w[(i + 1) % 7]) - pitch(w[i])); return withShowcase(choice(r, x.ask(w[i], w[(i + 1) % 7]), d === 1 ? x.semitone : x.tone, [x.semitone, x.tone, x.toneAndHalf], d === 1 ? x.explainSemitone : x.explainTone), [[midiOf(w[i])], [midiOf(w[i]) + d], [midiOf(w[i])], [midiOf(w[i]) + d]]) },
        'hear-tone': (r) => { const x = texts()['t-steps'].questions['hear-tone']; const a = int(r, 55, 68); const d = pick(r, [1, 2]); return choice(r, x.ask, d === 1 ? x.semitone : x.tone, [x.semitone, x.tone], d === 1 ? x.explainSemitone : x.explainTone, [[a], [a + d], [a], [a + d]]) },
      },
    },
    {
      id: 't-clock', icon: 'clock', patch: 'circle',
      cards: () => [{ demo: { t: 'sum', from: 9, advance: 7 } }],
      questions: {
        sum: (r) => { const x = texts()['t-clock'].questions.sum; const a = int(r, 4, 11); const b = int(r, 3, 11); return withShowcase({ t: 'number', question: x.ask(a, b), answer: mod12(a + b), explain: a + b >= 12 ? x.explainAround(a, b) : x.explainFits(a, b) }, { clip: Array.from({ length: b + 1 }, (_, i) => [60 + a + i]), step: 0.16 }) },
        mark: (r) => { const x = texts()['t-clock'].questions.mark; const a = int(r, 0, 11); const n = pick(r, [3, 4, 5, 7, 9]); const to = both(mod12(a + n)); return { t: 'clock', question: x.ask(n, SHARPS[a]), target: [mod12(a + n)], given: [a], explain: a + n >= 12 ? x.explainAround(a, n, to) : x.explainFits(a, n, to) } },
        orbit: (r) => { const x = texts()['t-clock'].questions.orbit; const k = pick(r, [2, 3, 4, 6] as const); return withShowcase({ t: 'number', question: x.ask(k), answer: orbit(k), explain: x.explain(k, orbit(k)) }, { clip: Array.from({ length: orbit(k) + 1 }, (_, i) => [60 + i * k]), step: 0.3 }) },
        distance: (r) => { const x = texts()['t-clock'].questions.distance; const a = int(r, 0, 11); const b = mod12(a + int(r, 1, 11)); return withShowcase({ t: 'number', question: x.ask(SHARPS[a], a, SHARPS[b], b), answer: mod12(b - a), explain: b >= a ? x.explain(a, b) : x.explainNegative(a, b) }, { clip: Array.from({ length: mod12(b - a) + 1 }, (_, i) => [60 + a + i]), step: 0.16 }) },
      },
    },
    {
      id: 't-intervals', icon: 'headphones', patch: 'hexagon',
      cards: () => [{ demo: { t: 'intervals' } }, { demo: { t: 'wave-fit' } }],
      questions: {
        name: (r) => { const x = texts()['t-intervals'].questions.name; const names = t.music.intervals; const n = int(r, 1, 11); return withShowcase(choice(r, x.ask(n), names[n], names.slice(1, 12), x.explain(n, names[n])), [[52], [52 + n], [52, 52 + n]]) },
        semitones: (r) => { const x = texts()['t-intervals'].questions.semitones; const n = pick(r, [3, 4, 5, 7, 9, 10]); const name = t.music.intervals[n]; return withShowcase({ t: 'number', question: x.ask(name), answer: n, explain: x.explain(name, n) }, [[52], [52 + n], [52, 52 + n]]) },
        play: (r) => { const x = texts()['t-intervals'].questions.play; const a = int(r, 0, 11); const n = pick(r, [3, 4, 5, 7]); return { t: 'keyboard', question: x.ask(t.music.intervals[n], SHARPS[a]), target: [mod12(a + n)], order: false, given: [a], explain: x.explain(n, SHARPS[a], both(mod12(a + n))) } },
        listen: (r) => { const x = texts()['t-intervals'].questions.listen; const names = t.music.intervals; const set = pick(r, [[3, 4], [4, 7], [6, 7], [5, 7], [3, 7, 12], [4, 6, 12]]); const n = pick(r, set); const a = int(r, 52, 64); return choice(r, x.ask, names[n], set.map((i) => names[i]), x.explain(n, names[n]), [[a], [a + n], [a, a + n]]) },
      },
    },
    {
      id: 't-harmonics', icon: 'guitar', patch: 'pick',
      cards: () => {
        const x = texts()['t-harmonics'].cards
        return [
          { demo: { t: 'string' } },
          { demo: { t: 'clock', notes: [0, 4, 7], start: 'polygon' }, listen: [{ name: x.second.listen[0], clip: [[48], [60], [67], [72], [76], [79]] }, { name: x.second.listen[1], clip: [[48], [48, 60], [48, 60, 67], [48, 60, 67, 72], [48, 60, 67, 72, 76], [48, 60, 67, 72, 76, 79]], step: 0.6 }] },
          { demo: { t: 'distortion' } },
        ]
      },
      questions: {
        frequency: (r) => { const x = texts()['t-harmonics'].questions.frequency; const f = pick(r, [80, 100, 110, 150, 220]); const k = int(r, 2, 6); return withShowcase({ t: 'number', question: x.ask(f, k), answer: f * k, suffix: 'Hz', explain: x.explain(f, k) }, [[hz(f)], [hz(f * k)], [hz(f), hz(f * k)]]) },
        note: (r) => { const x = texts()['t-harmonics'].questions.note; const a = int(r, 0, 11); const k = pick(r, [3, 5, 6] as const); const p = mod12(a + Math.round(12 * Math.log2(k))); return { t: 'keyboard', question: x.ask(k, FLATS[a]), target: [p], order: false, given: [a], explain: x.explain(k, both(p)) } },
        multiple: (r) => { const x = texts()['t-harmonics'].questions.multiple; const f = pick(r, [80, 100, 110, 120]); const k = int(r, 2, 5); return withShowcase(choice(r, x.ask(f), `${f * k} Hz`, [1.5, 2.5, 3.5, 4.5].map((n) => `${f * n} Hz`), x.explain(f, k)), [[hz(f)], [hz(f * k)], [hz(f), hz(f * k)]]) },
        difference: (r) => { const x = texts()['t-harmonics'].questions.difference; const f = pick(r, [80, 100, 110, 120, 200, 220]); return withShowcase({ t: 'number', question: x.ask(f, f * 1.5), answer: f / 2, suffix: 'Hz', explain: x.explain(f, f * 1.5) }, { clip: [[hz(f), hz(f * 1.5)], [], [hz(f / 2)]], step: 0.7, voice: 'metal' }) },
        'why-fifth': (r) => { const x = texts()['t-harmonics'].questions['why-fifth']; return withShowcase(choice(r, x.ask, x.right, x.wrong, x.explain), { clip: [[45, 52, 57], [], [45, 49, 57]], step: 0.7, voice: 'metal', names: x.names }) },
      },
    },
  ],
}
