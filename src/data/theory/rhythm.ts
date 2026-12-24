import { t } from '../../i18n'
import { clickClip, choice, withShowcase, NOTE_VALUES, rhythmClip, frac, int, pick, pulses } from './helpers'
import type { Theme } from './types'

const texts = () => t.theory.rhythm.lessons
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
/** "3 + _ + 2": the accents of a bar, with a blank at `hole`. */
const adding = (groups: number[], hole = -1) => groups.map((x, j) => (j === hole ? '_' : x)).join(' + ')
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
const lcm = (a: number, b: number) => (a * b) / gcd(a, b)

export const rhythm: Theme = {
  id: 'rhythm', color: '#ff5b8a',
  lessons: [
    {
      id: 't-note-values', icon: 'metronome', patch: 'pick',
      cards: () => [{ demo: { t: 'values' } }, { demo: { t: 'dot' } }],
      questions: {
        complete: (r) => { const x = texts()['t-note-values'].questions.complete; const filled = pick(r, [[2], [1], [1, 0.5], [2, 0.5], [0.5, 0.5, 1], [1, 1, 0.5], [2, 1, 0.5]]); const s = sum(filled); return { t: 'bar', question: x.ask, target: 4, filled, explain: x.explain(frac(s), frac(4 - s)) } },
        'how-many-fit': (r) => { const x = texts()['t-note-values'].questions['how-many-fit']; const a = pick(r, [0, 1, 2]); const b = pick(r, [a + 1, a + 2]); const big = NOTE_VALUES[a]; const small = NOTE_VALUES[b]; const n = big.beats / small.beats; return withShowcase({ t: 'number', question: x.ask(t.music.noteValues[small.id].many, t.music.noteValues[big.id].one), answer: n, explain: x.explain(frac(big.beats), frac(small.beats), n) }, { clip: rhythmClip([big.beats, ...Array(n).fill(small.beats)]), step: 0.13 }) },
        dotted: (r) => { const x = texts()['t-note-values'].questions.dotted; const f = pick(r, NOTE_VALUES.slice(1, 4)); const beats = (n: number) => x.beats(n, frac(n)); return withShowcase(choice(r, x.ask(t.music.noteValues[f.id].one), beats(f.beats * 1.5), NOTE_VALUES.slice(0, 4).flatMap((v) => [v.beats, v.beats * 1.5]).filter((n) => n <= 4).map(beats), x.explain(frac(f.beats), frac(f.beats / 2))), { clip: rhythmClip([f.beats, f.beats * 1.5]), step: 0.15 }) },
      },
    },
    {
      id: 't-bpm', icon: 'hourglass', patch: 'banner',
      cards: () => [{ demo: { t: 'tempo' } }],
      questions: {
        beat: (r) => { const x = texts()['t-bpm'].questions.beat; const b = pick(r, [60, 75, 80, 100, 120, 125, 150, 200]); return withShowcase({ t: 'number', question: x.ask(b), answer: 60000 / b, suffix: 'ms', explain: x.explain(b, 60000 / b) }, { clip: clickClip(b > 100 ? 8 : 4), step: 60 / b }) },
        eighth: (r) => { const x = texts()['t-bpm'].questions.eighth; const b = pick(r, [60, 75, 100, 120, 150]); return withShowcase({ t: 'number', question: x.ask(b), answer: 30000 / b, suffix: 'ms', explain: x.explain(60000 / b, 30000 / b) }, { clip: clickClip(8, 2), step: 30 / b }) },
        bars: (r) => { const x = texts()['t-bpm'].questions.bars; const b = pick(r, [60, 80, 100, 120, 140, 160]); const m = pick(r, [1, 2, 4]); return withShowcase({ t: 'number', question: x.ask(m, b), answer: (b * m) / 4, explain: x.explain(b * m, (b * m) / 4) }, { clip: clickClip(8), step: 60 / b }) },
      },
    },
    {
      id: 't-triplets', icon: 'drums', patch: 'circle',
      cards: () => {
        const x = texts()['t-triplets'].cards
        return [
          { demo: { t: 'pulses', foot: 1, rows: [{ name: x.first.rows[0], groups: [2, 2, 2, 2], beats: 4 }, { name: x.first.rows[1], groups: [3, 3, 3, 3], beats: 4 }] } },
          { demo: { t: 'pulses', rows: [{ name: '3/4', groups: [2, 2, 2], beats: 3 }, { name: '6/8', groups: [3, 3], beats: 3 }] } },
        ]
      },
      questions: {
        'how-many': (r) => { const x = texts()['t-triplets'].questions['how-many']; const n = int(r, 2, 8); return withShowcase({ t: 'number', question: x.ask(n), answer: 3 * n, explain: x.explain(n, 3 * n) }, { clip: pulses(Array(n).fill(3)), step: 0.17 }) },
        'foot-on-floor': (r) => { const x = texts()['t-triplets'].questions['foot-on-floor']; const n = pick(r, [6, 9, 12]); return withShowcase({ t: 'number', question: x.ask(n), answer: n / 3, explain: x.explain(n, n / 3) }, { clip: pulses(Array(n / 3).fill(3)), step: 0.22 }) },
        complete: (r) => { const x = texts()['t-triplets'].questions.complete; const filled = pick(r, [[0.5], [1], [0.5, 0.5], [1, 0.5], [0.5, 0.5, 0.5], [2]]); const s = sum(filled); return { t: 'bar', question: x.ask, target: 3, filled, explain: x.explain(s * 2, 6 - s * 2) } },
        duration: (r) => { const x = texts()['t-triplets'].questions.duration; const b = pick(r, [50, 80, 100, 125, 160, 200]); return withShowcase({ t: 'number', question: x.ask(b), answer: 20000 / b, suffix: 'ms', explain: x.explain(b, 60000 / b, 20000 / b) }, { clip: pulses([3, 3, 3, 3]), step: 20 / b }) },
        listen: (r) => { const x = texts()['t-triplets'].questions.listen; const n = pick(r, [2, 3, 4] as const); return choice(r, x.ask, x.option(n), [2, 3, 4].map(x.option), x.explain[n], pulses(Array(12 / n).fill(n)), 0.24) },
      },
    },
    {
      id: 't-syncopation', icon: 'bolt', patch: 'diamond',
      cards: () => {
        const x = texts()['t-syncopation'].cards
        return [
          { demo: { t: 'pulses', drums: 'rock', rows: [{ name: x.first.rows[0], groups: [2, 2, 2, 2], beats: 4 }, { name: x.first.rows[1], groups: [3, 5], beats: 4 }] } },
          { demo: { t: 'pulses', drums: 'rock', rows: [{ name: '4 + 4', groups: [4, 4], beats: 4 }, { name: '3 + 3 + 2', groups: [3, 3, 2], beats: 4 }] } },
          { demo: { t: 'claps' } },
        ]
      },
      questions: {
        where: (r) => { const x = texts()['t-syncopation'].questions.where; const g = pick(r, [[3, 3, 2], [3, 2, 3], [2, 3, 3]]); const i = pick(r, [1, 2] as const); const p = sum(g.slice(0, i)); return withShowcase(choice(r, x.ask(adding(g), i === 1 ? 2 : 3), x.option(p), [1, 2, 3, 4, 5, 6, 7].map(x.option), x.explain(p)), { clip: pulses(g, 2), step: 0.24 }) },
        counting: (r) => { const x = texts()['t-syncopation'].questions.counting; const p = int(r, 1, 7); return withShowcase(choice(r, x.ask(p + 1), x.option(p), [1, 2, 3, 4, 5, 6, 7].map(x.option), x.explain(p + 1)), { clip: Array.from({ length: 8 }, (_, i) => [i === p ? 74 : 62]), step: 0.26, names: x.names }) },
        'close-bar': (r) => { const x = texts()['t-syncopation'].questions['close-bar']; const g = pick(r, [[3, 3, 2], [3, 3, 3, 3, 4], [3, 3, 4, 3, 3], [5, 5, 6], [2, 3, 3]]); const i = int(r, 0, g.length - 1); const s = sum(g); return withShowcase({ t: 'number', question: x.ask(s, s === 8, adding(g, i)), answer: g[i], explain: x.explain(s, adding(g)) }, { clip: pulses(g), step: 0.2 }) },
        snare: (r) => { const x = texts()['t-syncopation'].questions.snare; return withShowcase(choice(r, x.ask, x.right, x.wrong, x.explain), { clip: [[], [76], [], [76], [], [76], [], [76]], step: 0.5, drums: 'rock', names: ['2', '4', '2', '4'] }) },
        listen: (r) => { const x = texts()['t-syncopation'].questions.listen; const g = pick(r, [[4, 4], [3, 3, 2]]); return choice(r, x.ask, adding(g), ['4 + 4', '3 + 3 + 2'], g.length === 2 ? x.explainEven : x.explainSyncopated, pulses(g, 2), 0.24) },
      },
    },
    {
      id: 't-odd-meters', icon: 'spider', patch: 'coffin',
      cards: () => {
        const x = texts()['t-odd-meters'].cards
        return [
          { demo: { t: 'time-signature' } },
          { demo: { t: 'pulses', rows: [{ name: '4/4', groups: [2, 2, 2, 2], beats: 4 }, { name: '7/8', groups: [2, 2, 3], beats: 3.5 }, { name: '5/8', groups: [3, 2], beats: 2.5 }] } },
          { demo: { t: 'pulses', shared: x.third.shared, rows: [{ name: x.third.rows[0], groups: Array(8).fill(3), beats: 12 }, { name: x.third.rows[1], groups: [8, 8, 8], beats: 12 }] } },
        ]
      },
      questions: {
        sixteenths: (r) => { const x = texts()['t-odd-meters'].questions.sixteenths; const [n, d] = pick(r, [[7, 8], [5, 8], [5, 4], [7, 4], [3, 4], [9, 8]]); return withShowcase({ t: 'number', question: x.ask(`${n}/${d}`), answer: (n * 16) / d, explain: x.explain(n, d === 8, 16 / d, (n * 16) / d) }, { clip: pulses(Array(n).fill(16 / d)), step: 0.12 }) },
        complete: (r) => { const x = texts()['t-odd-meters'].questions.complete; const [signature, target, filled] = pick(r, [['5/4', 5, [2, 1]], ['5/4', 5, [1, 1, 1]], ['5/4', 5, [2, 2]], ['7/8', 3.5, [1, 1]], ['7/8', 3.5, [1, 0.5]], ['7/8', 3.5, [2]], ['5/8', 2.5, [1]], ['5/8', 2.5, [0.5, 1]]] as [string, number, number[]][]); const s = sum(filled); return { t: 'bar', question: x.ask(signature), target, filled, explain: x.explain(signature, frac(target), frac(s), frac(target - s)) } },
        split: (r) => { const x = texts()['t-odd-meters'].questions.split; const g = pick(r, [[3, 2], [2, 2, 3], [3, 2, 2], [2, 3, 2], [2, 2, 2, 3], [3, 3, 3, 2]]); const i = int(r, 0, g.length - 1); const s = sum(g); return withShowcase({ t: 'number', question: x.ask(s, adding(g, i)), answer: g[i], explain: `${adding(g)} = ${s}.` }, { clip: pulses(g, 2), step: 0.21 }) },
        meeting: (r) => { const x = texts()['t-odd-meters'].questions.meeting; const [a, b] = pick(r, [[3, 8], [5, 8], [7, 8], [6, 8], [3, 4], [5, 4]]); const m = lcm(a, b); return withShowcase({ t: 'number', question: x.ask(a, b), answer: m, explain: x.explain(a, b, m) }, { clip: Array.from({ length: m + 1 }, (_, i) => [...(i % a ? [] : [74]), ...(i % b ? [] : [55])]), step: 0.13 }) },
        listen: (r) => { const x = texts()['t-odd-meters'].questions.listen; const n = pick(r, [4, 5, 7]); return choice(r, x.ask, String(n), ['4', '5', '7'], n === 4 ? x.explainFour : x.explain(n), pulses([n], 3), 0.32) },
      },
    },
  ],
}
