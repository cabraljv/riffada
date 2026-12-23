import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { DEGREES, dominantOf, FIFTHS, harmonicField, mod12, pitch, SCALES, scalePitches, spellChord, spellScale } from '../../music/scales'
import { voiceLed, choice, chordClips, withShowcase, int, KEYS, pick, rootMidi, run, shuffle } from './helpers'
import type { Theme } from './types'

const texts = () => t.theory.progressions.lessons
/** Guitar keys, with few sharps and flats. */
const OPEN_KEYS = ['C', 'G', 'D', 'A', 'E']
const MINOR_KEYS = ['A', 'E', 'D', 'B', 'G', 'C']
/** Basic blues: the degree of each of the twelve bars. */
const BLUES = [0, 0, 0, 0, 3, 3, 0, 0, 4, 3, 0, 0]
const BLUES_CHORD: Record<number, number[]> = { 0: [45, 61, 64, 67], 3: [50, 60, 62, 66], 4: [52, 59, 62, 68] }
const TWELVE_BARS = BLUES.map((g) => BLUES_CHORD[g])
const sevenths = (k: string) => spellScale(k, 'major').map((n) => `${n}7`)
const TURNS = [[0, 4, 5, 3], [0, 5, 3, 4], [5, 3, 0, 4]]
/** The answer played by the band, half a bar per chord. */
const LOOP_BAND = { band: { beats: 2 } }
/** The G7 close to the chords of `voiceLed`. */
const V7 = [55, 59, 62, 65]

export const progressionsTheme: Theme = {
  id: 'progressions', color: '#4fa8ff',
  lessons: [
    {
      id: 't-tension', icon: 'fire', patch: 'shield',
      cards: () => {
        const x = texts()['t-tension'].cards
        return [
          { demo: { t: 'voices' }, listen: [{ name: x.first.listen[0], names: ['G7', 'C'], clip: [V7, [48, 60, 64, 67]], step: 1 }, { name: x.first.listen[1], names: ['G7', 'C'], clip: [[59, 65], [60, 64]], step: 1, band: { style: 'slow', tone: 'clean' } }, { name: 'C F G7 C', names: ['C', 'F', 'G7', 'C'], clip: [...voiceLed([0, 3]), V7, ...voiceLed([0])], step: 0.8 }] },
          { demo: { t: 'voices' }, listen: [{ name: x.second.listen[0], names: ['C', 'F', 'G7', 'C'], clip: [...voiceLed([0, 3]), V7, ...voiceLed([0])], step: 0.7 }, { name: x.second.listen[1], names: ['C', 'G', 'F', 'C'], clip: voiceLed([0, 4, 3, 0]), step: 0.7, band: { style: 'slow' } }, { name: x.second.listen[2], names: ['C', 'F', 'C', 'G'], clip: voiceLed([0, 3, 0, 4]), step: 0.7 }, { name: x.second.listen[3], names: ['C', 'F', 'G7', 'Am'], clip: [...voiceLed([0, 3]), V7, ...voiceLed([5])], step: 0.7 }] },
        ]
      },
      questions: {
        dominant: (r) => { const x = texts()['t-tension'].questions.dominant; const k = pick(r, KEYS); const s = spellScale(k, 'major'); return withShowcase(choice(r, x.ask(k), dominantOf(k), [`${s[4]}m7`, say.chord(`${s[3]}maj7`), `${s[1]}m7`, `${s[5]}m7`], x.explain(k, dominantOf(k), spellChord(s[4], '7').join(' '))), chordClips([dominantOf(k), k], { step: 0.9 })) },
        resolve: (r) => { const x = texts()['t-tension'].questions.resolve; const k = pick(r, KEYS); const s = spellScale(k, 'major'); return withShowcase(choice(r, x.ask(dominantOf(k)), k, [s[4], s[3], s[1]], x.explain(s[4], k)), chordClips([dominantOf(k), k], { step: 0.9 })) },
        tritone: (r) => { const x = texts()['t-tension'].questions.tritone; const s = pick(r, KEYS); const c = spellChord(spellScale(s, 'major')[4], '7'); return { t: 'keyboard', question: x.ask(`${c[0]}7`), target: [pitch(c[1]), pitch(c[3])], order: false, given: [pitch(c[0])], explain: x.explain(`${c[0]}7`, c.join(' '), c[1], c[3]) } },
        step: (r) => { const x = texts()['t-tension'].questions.step; const k = pick(r, KEYS); const c = spellChord(spellScale(k, 'major')[4], '7'); const home = spellChord(k, ''); const up = r() < 0.5; const [from, to] = up ? [c[1], home[0]] : [c[3], home[1]]; return { t: 'clock', question: x.ask(`${c[0]}7`, k, from), target: [pitch(to)], given: [pitch(from)], explain: (up ? x.explainUp : x.explainDown)(from, to, k, home.join(' ')) } },
        listen: (r) => { const x = texts()['t-tension'].questions.listen; const s = int(r, -4, 4); const end = pick(r, ['home', 'open', 'deceptive'] as const); const v = V7.map((m) => m + s); const clip = { home: [...voiceLed([0, 3], s), v, ...voiceLed([0], s)], open: [...voiceLed([0, 3, 0], s), v], deceptive: [...voiceLed([0, 3], s), v, ...voiceLed([5], s)] }[end]; return choice(r, x.ask, x.options[end], [x.options.home, x.options.open, x.options.deceptive], x.explain[end], clip, 0.6) },
      },
    },
    {
      id: 't-three-minors', icon: 'skull', patch: 'coffin',
      cards: () => {
        const x = texts()['t-three-minors'].cards
        return [
          { demo: { t: 'voices' }, listen: [{ name: x.first.listen[0], names: ['Em', 'Am'], clip: [[52, 59, 64, 67], [45, 60, 64, 69]], step: 1 }, { name: x.first.listen[1], names: ['E7', 'Am'], clip: [[52, 59, 62, 68], [45, 60, 64, 69]], step: 1 }, { name: 'Am F E7 Am', names: ['Am', 'F', 'E7', 'Am'], clip: [[45, 60, 64, 69], [41, 60, 65, 69], [40, 59, 62, 68], [45, 60, 64, 69]], step: 0.8, band: { beatLength: 0.4 } }] },
          { demo: { t: 'steps', scale: 'minor', tonic: 'A', compare: ['minor', 'harmonic', 'melodic'], mood: true }, listen: [{ name: x.second.listen[0], clip: [[69], [71], [72], [71], [72], [74], [76], [77], [80], [77], [76], [74], [72], [71], [69]], step: 0.15, voice: 'metal', drums: 'metal', beatLength: 0.3, scale: 'harmonic' }] },
        ]
      },
      questions: {
        'leading-tone': (r) => { const x = texts()['t-three-minors'].questions['leading-tone']; const k = pick(r, MINOR_KEYS); const n = spellScale(k, 'minor')[6]; const h = spellScale(k, 'harmonic')[6]; return { t: 'keyboard', question: x.ask(n, k), target: [pitch(h)], order: false, given: [pitch(k)], explain: x.explain(n, h, k) } },
        spelling: (r) => { const x = texts()['t-three-minors'].questions.spelling; const k = pick(r, MINOR_KEYS); const id = pick(r, ['harmonic', 'melodic'] as const); return withShowcase(choice(r, x.ask(t.music.scales[id].name, k), spellScale(k, id).join(' '), (['minor', 'harmonic', 'melodic', 'major'] as const).map((s) => spellScale(k, s).join(' ')), x.explain[id]), { clip: run(rootMidi(k), id), step: 0.26 }) },
        recipe: (r) => { const x = texts()['t-three-minors'].questions.recipe; const id = pick(r, ['harmonic', 'melodic'] as const); const p = SCALES[id].steps.map(String); return withShowcase({ t: 'build', question: x.ask(t.music.scales[id].name), pieces: [...p].sort(), answer: p, explain: x.explain[id](p.join(' ')) }, { clip: run(57, id), step: 0.28 }) },
        dominant: (r) => { const x = texts()['t-three-minors'].questions.dominant; const k = pick(r, MINOR_KEYS); const s = spellScale(k, 'minor'); return withShowcase(choice(r, x.ask(k), `${s[4]}7`, [`${s[4]}m7`, `${s[6]}m7`, `${s[3]}m7`, say.chord(`${s[4]}maj7`)], x.explain(`${s[4]}7`, spellChord(s[4], '7').join(' '), spellScale(k, 'harmonic')[6])), chordClips([`${k}m`, `${s[4]}7`, `${k}m`], { step: 0.8 })) },
        listen: (r) => { const x = texts()['t-three-minors'].questions.listen; const ids = ['minor', 'harmonic', 'melodic'] as const; const id = pick(r, ids); return choice(r, x.ask, t.music.scales[id].name, ids.map((s) => t.music.scales[s].name), x.explain[id], run(int(r, 55, 60), id)) },
      },
    },
    {
      id: 't-progressions', icon: 'van', patch: 'hexagon',
      cards: () => {
        const x = texts()['t-progressions'].cards
        return [
          { demo: { t: 'grid', common: true, rows: [{ name: x.first.rows[0], chords: ['C', 'Am'] }, { name: x.first.rows[1], chords: ['F', 'Dm'] }, { name: x.first.rows[2], chords: ['G', 'B°'] }] }, listen: [{ name: 'I IV V I', names: ['C', 'F', 'G', 'C'], clip: voiceLed([0, 3, 4, 0]), band: { beatLength: 0.42 } }, { name: 'vi ii V I', names: ['Am', 'Dm', 'G', 'C'], clip: voiceLed([5, 1, 4, 0]), band: { beatLength: 0.42 } }] },
          { demo: { t: 'voices' }, listen: [{ name: 'I V vi IV', names: ['C', 'G', 'Am', 'F'], clip: voiceLed([0, 4, 5, 3]), step: 0.8 }, { name: 'I vi IV V', names: ['C', 'Am', 'F', 'G'], clip: voiceLed([0, 5, 3, 4]), step: 0.8, band: { style: 'slow', tone: 'clean' } }, { name: 'vi IV I V', names: ['Am', 'F', 'C', 'G'], clip: voiceLed([5, 3, 0, 4]), step: 0.8, band: { beatLength: 0.4 } }, { name: 'ii V I', names: ['Dm', 'G', 'C'], clip: voiceLed([1, 4, 0]), step: 0.8, band: { style: 'slow', tone: 'clean' } }] },
          { demo: { t: 'voices' }, listen: [{ name: x.third.listen[0], names: ['Am', 'F', 'G', 'Am'], clip: [[45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67], [45, 60, 64, 69]], step: 0.8, band: { style: 'metal', tone: 'metal', beatLength: 0.4 } }, { name: x.third.listen[1], names: ['Am', 'G', 'F', 'E'], clip: [[45, 60, 64, 69], [43, 59, 62, 67], [41, 57, 60, 65], [40, 56, 59, 64]], step: 0.8, band: { beatLength: 0.42 } }] },
        ]
      },
      questions: {
        build: (r) => { const x = texts()['t-progressions'].questions.build; const k = pick(r, KEYS); const g = pick(r, TURNS); const f = harmonicField(k); const answer = g.map((i) => f[i]); return withShowcase({ t: 'build', question: x.ask(g.map((i) => DEGREES[i]).join(' '), k), pieces: shuffle(r, answer), answer, explain: x.explain(k, f.join(' '), answer.join(' ')) }, chordClips(answer, LOOP_BAND)) },
        degrees: (r) => { const x = texts()['t-progressions'].questions.degrees; const k = pick(r, KEYS); const g = pick(r, TURNS); const f = harmonicField(k); const answer = g.map((i) => DEGREES[i]); return withShowcase({ t: 'build', question: x.ask(k, g.map((i) => f[i]).join(' ')), pieces: shuffle(r, answer), answer, explain: x.explain(k, g.map((i) => [f[i], DEGREES[i]])) }, chordClips(g.map((i) => f[i]), LOOP_BAND)) },
        family: (r) => { const x = texts()['t-progressions'].questions.family; const k = pick(r, KEYS); const f = harmonicField(k); const [id, answer, outside] = pick(r, [['home', 5, [1, 3, 4]], ['away', 1, [0, 4, 5]], ['away', 3, [0, 4, 5]], ['tension', 4, [0, 1, 3, 5]]] as ['home' | 'away' | 'tension', number, number[]][]); return withShowcase(choice(r, x.ask[id](k), f[answer], outside.map((i) => f[i]), x.explain(f)), chordClips([f[0], f[answer]])) },
        minor: (r) => { const x = texts()['t-progressions'].questions.minor; const k = pick(r, ['A', 'E', 'D', 'B']); const s = spellScale(k, 'minor'); return withShowcase(choice(r, x.ask(k), `${k}m ${s[5]} ${s[6]}`, [`${k}m ${s[6]} ${s[5]}`, `${k}m ${s[3]}m ${s[4]}m`, `${k}m ${s[5]}m ${s[6]}m`], x.explain(k, s.join(' '), s[5], s[6])), chordClips([`${k}m`, s[5], s[6], `${k}m`], { band: { style: 'metal', tone: 'metal', beatLength: 0.4, beats: 2 } })) },
        listen: (r) => { const x = texts()['t-progressions'].questions.listen; const minor = r() < 0.5; return choice(r, x.ask, minor ? x.minor : x.major, [x.major, x.minor], minor ? x.explainMinor : x.explainMajor, voiceLed(minor ? [5, 3, 0, 4] : [0, 4, 5, 3], int(r, -4, 4)), 0.7) },
      },
    },
    {
      id: 't-blues', icon: 'bar', patch: 'banner',
      cards: () => {
        const x = texts()['t-blues'].cards
        return [
          { demo: { t: 'grid', rows: [{ name: x.first.rows[0], chords: ['A7', 'A7', 'A7', 'A7'] }, { name: x.first.rows[1], chords: ['D7', 'D7', 'A7', 'A7'] }, { name: x.first.rows[2], chords: ['E7', 'D7', 'A7', 'A7'] }] }, listen: [{ name: x.first.listen[0], clip: TWELVE_BARS, band: { beatLength: 0.42 } }, { name: x.first.listen[1], clip: TWELVE_BARS, step: 0.6 }] },
          { demo: { t: 'steps', scale: 'blues', tonic: 'A', compare: ['penta-minor', 'blues'], mood: true }, listen: [{ name: x.second.listen[0], clip: [[69], [72], [74], [75], [76], [], [75], [74], [72], [69], [], [67], [69], [], [], []], step: 0.21, voice: 'crunch', drums: 'rock', beatLength: 0.42, scale: 'blues' }] },
          { demo: { t: 'improv', notes: [57, 60, 62, 63, 64, 67, 69, 72], names: ['A', 'C', 'D', 'E♭', 'E', 'G', 'A', 'C'], base: [0, 3, 0, 4].map((g) => BLUES_CHORD[g]), band: { beatLength: 0.46 } } },
        ]
      },
      questions: {
        'which-bar': (r) => { const x = texts()['t-blues'].questions['which-bar']; const k = pick(r, OPEN_KEYS); const n = int(r, 0, 11); const c = sevenths(k); return withShowcase(choice(r, x.ask(k, n + 1), c[BLUES[n]], [c[0], c[3], c[4], c[1]], x.explain([0, 4, 8].map((i) => BLUES.slice(i, i + 4).map((g) => c[g]).join(' ')))), chordClips(BLUES.map((g) => c[g]), { step: 0.36 })) },
        count: (r) => { const x = texts()['t-blues'].questions.count; const g = pick(r, [0, 3, 4]); return withShowcase({ t: 'number', question: x.ask(`${DEGREES[g]}7`), answer: BLUES.filter((b) => b === g).length, explain: x.explain }, { clip: TWELVE_BARS, step: 0.36, names: BLUES.map((b) => DEGREES[b]) }) },
        ending: (r) => { const x = texts()['t-blues'].questions.ending; const k = pick(r, OPEN_KEYS); const c = sevenths(k); const answer = BLUES.slice(8).map((g) => c[g]); return withShowcase({ t: 'build', question: x.ask(k), pieces: shuffle(r, answer), answer, explain: x.explain(answer.join(' ')) }, chordClips(answer, LOOP_BAND)) },
        'blue-note': (r) => { const x = texts()['t-blues'].questions['blue-note']; const k = pick(r, [...OPEN_KEYS, 'B']); return { t: 'keyboard', question: x.ask(k), target: [mod12(pitch(k) + 6)], order: false, given: [pitch(k)], explain: x.explain(k, spellScale(k, 'blues')[3]) } },
        scale: (r) => { const x = texts()['t-blues'].questions.scale; const k = pick(r, OPEN_KEYS); return { t: 'clock', question: x.ask(k), target: scalePitches(pitch(k), 'blues'), given: [pitch(k)], explain: x.explain(spellScale(k, 'blues').join(' ')) } },
      },
    },
    {
      id: 't-borrowed', icon: 'tape', patch: 'pick',
      cards: () => {
        const x = texts()['t-borrowed'].cards
        return [
          { demo: { t: 'voices' }, listen: [{ name: x.first.listen[0], names: ['D', 'C', 'G', 'D'], clip: [[50, 62, 66, 69], [48, 60, 64, 67], [43, 59, 62, 67], [50, 62, 66, 69]], step: 0.8 }, { name: x.first.listen[1], names: ['D', 'A', 'G', 'D'], clip: [[50, 62, 66, 69], [45, 61, 64, 69], [43, 59, 62, 67], [50, 62, 66, 69]], step: 0.8 }] },
          { demo: { t: 'voices' }, listen: [{ name: 'C F C', names: ['C', 'F', 'C'], clip: [[48, 60, 64, 67], [53, 60, 65, 69], [48, 60, 64, 67]], step: 0.9, band: { style: 'slow', tone: 'clean' } }, { name: 'C F Fm C', names: ['C', 'F', 'Fm', 'C'], clip: [[48, 60, 64, 67], [53, 60, 65, 69], [53, 60, 65, 68], [48, 60, 64, 67]], step: 0.9, band: { style: 'slow', tone: 'clean' } }, { name: 'G B C Cm', names: ['G', 'B', 'C', 'Cm'], clip: [[43, 59, 62, 67], [47, 59, 63, 66], [48, 60, 64, 67], [48, 60, 63, 67]], step: 0.9, band: { style: 'slow', tone: 'clean', beatLength: 0.62 } }] },
        ]
      },
      questions: {
        'flat-seven': (r) => { const x = texts()['t-borrowed'].questions['flat-seven']; const k = pick(r, OPEN_KEYS); const m = spellScale(k, 'minor'); const s = spellScale(k, 'major'); return withShowcase(choice(r, x.ask(k), m[6], [s[6], s[3], s[4], `${m[6]}m`], x.explain(k, m[6], spellChord(m[6], '').join(' '))), chordClips([k, m[6], s[3], k], LOOP_BAND)) },
        borrowed: (r) => { const x = texts()['t-borrowed'].questions.borrowed; const k = pick(r, OPEN_KEYS); const m = spellScale(k, 'minor'); const f = harmonicField(k).slice(0, 6); const c = pick(r, [m[2], m[5], m[6], `${m[3]}m`]); return withShowcase(choice(r, x.ask(k), c, f, x.explain(k, f.join(' '), c, m.join(' '))), chordClips([k, c, k])) },
        'falling-note': (r) => { const x = texts()['t-borrowed'].questions['falling-note']; const k = pick(r, OPEN_KEYS); const q = spellScale(k, 'major')[3]; const [from, to] = [spellChord(q, '')[1], spellChord(q, 'm')[1]]; return { t: 'keyboard', question: x.ask(q, `${q}m`), target: [pitch(to)], order: false, given: [pitch(q)], explain: x.explain(from, to) } },
        loop: (r) => { const x = texts()['t-borrowed'].questions.loop; const k = pick(r, OPEN_KEYS); const s = spellScale(k, 'major'); const answer = [k, spellScale(k, 'minor')[6], s[3], k]; return withShowcase({ t: 'build', question: x.ask(k), pieces: shuffle(r, answer), answer, explain: x.explain(answer[1], answer[2], answer.join(' ')) }, chordClips(answer, LOOP_BAND)) },
        listen: (r) => { const x = texts()['t-borrowed'].questions.listen; const s = int(r, -4, 4); const minor = r() < 0.5; return choice(r, x.ask, minor ? x.minor : x.major, [x.minor, x.major], minor ? x.explainMinor : x.explainMajor, [[48, 60, 64, 67], [53, 60, 65, 69], [53, 60, 65, minor ? 68 : 69], [48, 60, 64, 67]].map((c) => c.map((m) => m + s)), 0.8) },
      },
    },
    {
      id: 't-secondary', icon: 'pedal', patch: 'diamond',
      cards: () => {
        const x = texts()['t-secondary'].cards
        return [
          { demo: { t: 'voices' }, listen: [{ name: x.first.listen[0], names: ['C', 'G', 'Am'], clip: [[48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69]], step: 0.8 }, { name: x.first.listen[1], names: ['C', 'E7', 'Am'], clip: [[48, 60, 64, 67], [52, 59, 62, 68], [45, 60, 64, 69]], step: 0.8 }] },
          { demo: { t: 'clock', notes: [4, 9, 2, 7, 0], start: 'fifths' }, listen: [{ name: x.second.listen[0], clip: [[64], [69], [62], [67], [60]], step: 0.5, draws: true }, { name: x.second.listen[1], clip: [[52, 59, 62, 68], [45, 61, 64, 67], [50, 60, 62, 66], [43, 59, 62, 65], [48, 60, 64, 67]], band: { beatLength: 0.4 } }] },
        ]
      },
      questions: {
        which: (r) => { const x = texts()['t-secondary'].questions.which; const k = pick(r, KEYS); const s = spellScale(k, 'major'); const f = harmonicField(k); const i = pick(r, [1, 3, 4, 5]); return withShowcase(choice(r, x.ask(k, f[i]), dominantOf(s[i]), [1, 3, 4, 5, 0].map((j) => dominantOf(s[j])), x.explain(s[i], spellScale(s[i], 'major')[4], dominantOf(s[i]), DEGREES[i])), chordClips([k, dominantOf(s[i]), f[i]])) },
        'outside-note': (r) => { const x = texts()['t-secondary'].questions['outside-note']; const k = pick(r, ['C', 'G', 'D', 'F', 'B♭', 'E♭']); const s = spellScale(k, 'major'); const i = pick(r, [1, 4, 5]); const c = spellChord(spellScale(s[i], 'major')[4], '7'); const outside = c.filter((n) => !s.includes(n)); return { t: 'keyboard', question: x.ask(`${c[0]}7`, k), target: outside.map(pitch), order: false, given: [pitch(c[0])], explain: x.explain(`${c[0]}7`, c.join(' '), outside[0], s[i]) } },
        chain: (r) => { const x = texts()['t-secondary'].questions.chain; const i = int(r, 4, 8); const answer = [4, 3, 2, 1].map((n) => `${FIFTHS[i + n]}7`); return withShowcase({ t: 'build', question: x.ask(FIFTHS[i]), pieces: shuffle(r, answer), answer, explain: x.explain(FIFTHS[i], answer[3], FIFTHS[i + 1], answer[2], answer.join(' ')) }, chordClips([...answer, FIFTHS[i]], { step: 0.6 })) },
        listen: (r) => { const x = texts()['t-secondary'].questions.listen; const s = int(r, -4, 4); const outside = r() < 0.5; return choice(r, x.ask, outside ? x.outside : x.inKey, [x.outside, x.inKey], outside ? x.explainOutside : x.explainInKey, [[48, 60, 64, 67], outside ? [52, 59, 62, 68] : [43, 59, 62, 67], [45, 60, 64, 69]].map((c) => c.map((m) => m + s)), 0.8) },
      },
    },
  ],
}
