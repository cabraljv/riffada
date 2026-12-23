import { t } from '../../i18n'
import { accidentals, FIFTHS, FLATS, harmonicField, MAJOR_KEYS, mod12, pitch, spellScale } from '../../music/scales'
import { both, voiceLed, choice, chordClips, withShowcase, int, KEYS, pick, rootMidi, run, shuffle } from './helpers'
import type { Theme } from './types'

const texts = () => t.theory.keys.lessons

export const keysTheme: Theme = {
  id: 'keys', color: '#9b6bff',
  lessons: [
    {
      id: 't-fifths', icon: 'vinyl', patch: 'circle',
      cards: () => {
        const x = texts()['t-fifths'].cards
        return [
          { demo: { t: 'clock', notes: [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5], start: 'fifths' }, listen: [{ name: x.first.listen[0], clip: Array.from({ length: 13 }, (_, i) => [60 + mod12(i * 7)]), step: 0.4, draws: true }, { name: x.first.listen[1], clip: [0, 3, 6, 9, 0].map((n) => [60 + n]), step: 0.4, draws: true }, { name: x.first.listen[2], clip: [0, 4, 8, 0].map((n) => [60 + n]), step: 0.4, draws: true }] },
          { demo: { t: 'fifths' } },
        ]
      },
      questions: {
        accidentals: (r) => { const x = texts()['t-fifths'].questions.accidentals; const k = pick(r, MAJOR_KEYS.filter((n) => n !== 'C')); const n = accidentals(k); return withShowcase(choice(r, x.ask(k), x.count(n), [1, 2, 3, 4, 5].flatMap((i) => [x.count(i), x.count(-i)]), x.explain(k, Math.abs(n), spellScale(k, 'major').join(' '))), { clip: run(rootMidi(k), 'major'), step: 0.26 }) },
        'fifth-above': (r) => { const x = texts()['t-fifths'].questions['fifth-above']; const i = int(r, 2, 10); return { t: 'clock', question: x.ask(FIFTHS[i]), target: [pitch(FIFTHS[i + 1])], given: [pitch(FIFTHS[i])], explain: x.explain(FIFTHS[i], FIFTHS[i + 1]) } },
        'why-twelve': (r) => { const x = texts()['t-fifths'].questions['why-twelve']; return withShowcase(choice(r, x.ask, x.right, x.wrong, x.explain), { clip: Array.from({ length: 13 }, (_, i) => [60 + mod12(i * 7)]), step: 0.22 }) },
        sequence: (r) => { const x = texts()['t-fifths'].questions.sequence; const i = int(r, 2, 7); const s = FIFTHS.slice(i, i + 4); return withShowcase({ t: 'build', question: x.ask(s[0]), pieces: shuffle(r, s.slice(1)), answer: s.slice(1), explain: x.explain(s.join(', ')) }, chordClips(s, { step: 0.5 })) },
      },
    },
    {
      id: 't-degrees', icon: 'garage', patch: 'shield',
      cards: () => {
        const x = texts()['t-degrees'].cards
        return [
          { demo: { t: 'voices' }, listen: [{ name: x.first.listen[0], names: ['I: C', 'IV: F', 'V: G', 'I: C'], clip: [[48, 60, 64, 67], [53, 60, 65, 69], [55, 59, 62, 67], [48, 60, 64, 67]] }, { name: x.first.listen[1], names: ['I: G', 'V: D', 'vi: Em', 'IV: C'], clip: [[43, 59, 62, 67], [50, 57, 62, 66], [52, 59, 64, 67], [48, 60, 64, 67]] }, { name: x.first.listen[2], names: ['I: C', 'V: G', 'vi: Am', 'IV: F'], clip: voiceLed([0, 4, 5, 3]) }] },
        ]
      },
      questions: {
        'note-name': (r) => { const x = texts()['t-degrees'].questions['note-name']; const k = pick(r, KEYS); const i = pick(r, [1, 2, 3, 4, 5]); const s = spellScale(k, 'major'); return withShowcase(choice(r, x.ask(i + 1, ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i], k), s[i], s.filter((_, j) => j !== i), `${s.map((n, j) => (j === i ? `[${n}]` : n)).join(' ')}.`), { clip: run(rootMidi(k), 'major').slice(0, i + 1), step: 0.3 }) },
        'play-fifth': (r) => { const x = texts()['t-degrees'].questions['play-fifth']; const k = pick(r, KEYS); return { t: 'keyboard', question: x.ask(k), target: [mod12(pitch(k) + 7)], order: false, given: [pitch(k)], explain: x.explain(spellScale(k, 'major')[4]) } },
        'hear-cadence': (r) => { const x = texts()['t-degrees'].questions['hear-cadence']; const home = r() < 0.5; return choice(r, x.ask, home ? x.home : x.open, [x.home, x.open], home ? x.explainHome : x.explainOpen, [[48, 60, 64, 67], [53, 60, 65, 69], ...(home ? [[55, 59, 62, 67], [48, 60, 64, 67]] : [[48, 60, 64, 67], [55, 59, 62, 67]])]) },
      },
    },
    {
      id: 't-transpose', icon: 'van', patch: 'banner',
      cards: () => [{ demo: { t: 'transpose' } }],
      questions: {
        sequence: (r) => { const x = texts()['t-transpose'].questions.sequence; const a = pick(r, ['C', 'G', 'D', 'A']); const b = pick(r, ['C', 'G', 'D', 'A', 'E', 'F'].filter((n) => n !== a)); const from = [0, 4, 5, 3].map((i) => harmonicField(a)[i]); const to = [0, 4, 5, 3].map((i) => harmonicField(b)[i]); return withShowcase({ t: 'build', question: x.ask(from.join(' '), a, b), pieces: shuffle(r, to), answer: to, explain: x.explain(mod12(pitch(b) - pitch(a)), to.join(' ')) }, chordClips([...from, ...to], { step: 0.5 })) },
        capo: (r) => { const x = texts()['t-transpose'].questions.capo; const c = int(r, 1, 5); const shape = pick(r, ['C', 'G', 'D', 'A', 'E']); const s = mod12(pitch(shape) + c); return withShowcase(choice(r, x.ask(c, shape), FLATS[s], [FLATS[mod12(s + 1)], FLATS[mod12(s - 1)], FLATS[mod12(s + 2)], shape], x.explain(shape, c, both(s))), chordClips([shape, FLATS[s]])) },
        semitones: (r) => { const x = texts()['t-transpose'].questions.semitones; const a = int(r, 0, 11); const b = mod12(a + int(r, 1, 11)); return withShowcase({ t: 'number', question: x.ask(FLATS[a], FLATS[b]), answer: mod12(b - a), explain: x.explain(a, b, mod12(b - a)) }, [[60 + a], [60 + a + mod12(b - a)]]) },
      },
    },
  ],
}
