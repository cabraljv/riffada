import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { chordOffsets, DEGREES, FLATS, harmonicField, mod12, pitch, SEVENTHS, spellChord, spellScale } from '../../music/scales'
import { blockChord, choice, chordClips, withShowcase, int, KEYS, pick, rootMidi, shuffle } from './helpers'
import type { Theme } from './types'

const texts = () => t.theory.chords.lessons

export const chordsTheme: Theme = {
  id: 'chords', color: '#ff8a2a',
  lessons: [
    {
      id: 't-triads', icon: 'amp', patch: 'diamond',
      cards: () => {
        const x = texts()['t-triads'].cards
        const o = x.first.options
        return [{ demo: { t: 'stack', options: [{ ...o[0], tail: '' }, { ...o[1], tail: 'm' }, { ...o[2], tail: '°' }, { ...o[3], tail: '+' }] } }]
      },
      questions: {
        build: (r) => { const x = texts()['t-triads'].questions.build; const a = int(r, 0, 11); const m = r() < 0.5; return { t: 'keyboard', question: x.ask(FLATS[a], m), target: [a, a + (m ? 3 : 4), a + 7].map(mod12), order: false, explain: x.explain(m) } },
        listen: (r) => { const x = texts()['t-triads'].questions.listen; const [id, d] = pick(r, [['major', [0, 4, 7]], ['minor', [0, 3, 7]], ['diminished', [0, 3, 6]]] as ['major' | 'minor' | 'diminished', number[]][]); const a = int(r, 52, 63); return choice(r, x.ask, x.options[id], [x.options.major, x.options.minor, x.options.diminished], x.explain[id], [d.map((n) => a + n), ...d.map((n) => [a + n]), d.map((n) => a + n)]) },
        clock: (r) => { const x = texts()['t-triads'].questions.clock; const a = int(r, 0, 11); return { t: 'clock', question: x.ask(FLATS[a]), target: [a, a + 4, a + 7].map(mod12), given: [a], explain: x.explain(a) } },
        'major-to-minor': (r) => { const x = texts()['t-triads'].questions['major-to-minor']; return withShowcase(choice(r, x.ask, x.right, x.wrong, x.explain), { clip: [[60, 64, 67], [60, 63, 67]], step: 0.8, names: x.names }) },
      },
    },
    {
      id: 't-diatonic', icon: 'ticket', patch: 'hexagon',
      cards: () => [{ demo: { t: 'field' } }],
      questions: {
        degree: (r) => { const x = texts()['t-diatonic'].questions.degree; const k = pick(r, KEYS); const f = harmonicField(k); const i = pick(r, [1, 2, 3, 4, 5]); return withShowcase(choice(r, x.ask(k, DEGREES[i]), f[i], [f[(i + 1) % 6], f[(i + 2) % 6], f[i].endsWith('m') ? f[i].slice(0, -1) : `${f[i]}m`, f[0]], x.explain(k, f.join(' '))), chordClips([k, f[i], k])) },
        'which-key': (r) => { const x = texts()['t-diatonic'].questions['which-key']; const k = pick(r, ['C', 'G', 'D', 'A', 'E']); const f = harmonicField(k); const p = pick(r, [[0, 4, 5, 3], [0, 3, 4, 0], [5, 3, 0, 4], [0, 5, 3, 4]]); return withShowcase(choice(r, x.ask(p.map((i) => f[i]).filter((c, i, a) => a.indexOf(c) === i).join(', ')), k, ['C', 'G', 'D', 'A', 'E', 'F'].filter((other) => { const g = harmonicField(other); return !p.every((i) => g.includes(f[i])) }), x.explain(k, f.join(' '))), chordClips(p.map((i) => f[i]), { step: 0.6 })) },
        intruder: (r) => { const x = texts()['t-diatonic'].questions.intruder; const k = pick(r, KEYS.slice(0, 6)); const f = harmonicField(k); const out = pick(r, KEYS.slice(0, 6).flatMap(harmonicField).filter((c) => !f.includes(c) && !c.endsWith('°'))); return withShowcase(choice(r, x.ask(k), out, f.slice(0, 6), x.explain(k, f.join(' '), out)), chordClips([k, f[3], out, k])) },
        types: (r) => { const x = texts()['t-diatonic'].questions.types; return withShowcase({ t: 'build', question: x.ask, pieces: shuffle(r, [x.major, x.major, x.major, x.minor, x.minor, x.minor, x.diminished]), answer: [x.major, x.minor, x.minor, x.major, x.major, x.minor, x.diminished], explain: x.explain }, chordClips(harmonicField('C'), { step: 0.5 })) },
      },
    },
    {
      id: 't-seventh', icon: 'ticket', patch: 'shield',
      cards: () => {
        const x = texts()['t-seventh'].cards
        const o = x.first.options
        return [
          { demo: { t: 'stack', options: [{ ...o[0], tail: 'maj7' }, { ...o[1], tail: 'm7' }, { ...o[2], tail: '7' }] } },
          { demo: { t: 'voices' }, listen: [{ name: x.second.listen[0], names: ['Cmaj7', 'F', 'Cmaj7'], clip: [[48, 60, 64, 71], [53, 60, 65, 69], [48, 60, 64, 71]], step: 0.9 }, { name: x.second.listen[1], names: ['C', 'C7', 'F'], clip: [[48, 60, 64, 67], [48, 60, 64, 70], [53, 60, 65, 69]], step: 0.9 }, { name: x.second.listen[2], names: ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7♭5'], clip: ([[60, 'maj7'], [62, 'm7'], [64, 'm7'], [65, 'maj7'], [67, '7'], [69, 'm7'], [71, 'm7♭5']] as const).map(([m, tail]) => blockChord(m, tail)), step: 0.7, band: { beats: 2, style: 'slow', tone: 'clean' } }] },
        ]
      },
      questions: {
        build: (r) => { const x = texts()['t-seventh'].questions.build; const k = pick(r, KEYS); const tail = pick(r, ['maj7', '7', 'm7'] as const); const c = say.chord(k + tail); return { t: 'keyboard', question: x.ask(c), target: spellChord(k, tail).map(pitch), order: false, explain: x.explain(c, spellChord(k, tail).join(' '), { maj7: '4 3 4', '7': '4 3 3', m7: '3 4 3' }[tail]) } },
        stack: (r) => { const x = texts()['t-seventh'].questions.stack; const [tail, answer] = pick(r, [['7', ['4', '3', '3']], ['m7', ['3', '4', '3']], ['m7♭5', ['3', '3', '4']]] as ['7' | 'm7' | 'm7♭5', string[]][]); const k = pick(r, ['C', 'D', 'G', 'A', 'E']); return withShowcase({ t: 'build', question: x.ask(say.chord(k + tail)), pieces: ['3', '3', '4'], answer, explain: x.explain[tail](answer.join(' ')) }, { clip: [...chordOffsets(tail).map((d) => [rootMidi(k) + d]), chordOffsets(tail).map((d) => rootMidi(k) + d)], step: 0.4 }) },
        semitones: (r) => { const x = texts()['t-seventh'].questions.semitones; const k = pick(r, KEYS); const tail = pick(r, ['7', 'maj7'] as const); const n = chordOffsets(tail)[3]; return withShowcase({ t: 'number', question: x.ask(say.chord(k + tail)), answer: n, explain: x.explain[tail](n, k, spellChord(k, tail)[3]) }, chordClips([k, k + tail])) },
        field: (r) => { const x = texts()['t-seventh'].questions.field; const k = pick(r, KEYS); const i = int(r, 0, 5); const n = spellScale(k, 'major')[i]; const tail = SEVENTHS[i]; return withShowcase(choice(r, x.ask(k, DEGREES[i]), say.chord(n + tail), SEVENTHS.map((y) => say.chord(n + y)), x.explain(k, spellChord(n, tail).join(' '), say.chord(n + tail))), chordClips([k, n + tail])) },
        listen: (r) => { const x = texts()['t-seventh'].questions.listen; const tail = pick(r, ['maj7', '7', 'm7'] as const); return choice(r, x.ask, x.options[tail], (['7', 'maj7', 'm7'] as const).map((y) => x.options[y]), x.explain[tail], [blockChord(int(r, 53, 62), tail)]) },
      },
    },
    {
      id: 't-inversions', icon: 'rust', patch: 'circle',
      cards: () => {
        const x = texts()['t-inversions'].cards
        return [
          { demo: { t: 'inversion' } },
          { demo: { t: 'voices', bass: true }, listen: [{ name: x.second.listen[0], names: ['C', 'G', 'Am'], clip: [[48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69]], step: 0.8 }, { name: x.second.listen[1], names: ['C', 'G/B', 'Am'], clip: [[48, 60, 64, 67], [47, 59, 62, 67], [45, 60, 64, 69]], step: 0.8 }] },
        ]
      },
      questions: {
        role: (r) => { const x = texts()['t-inversions'].questions.role; const k = pick(r, KEYS); const c = spellChord(k, ''); const i = pick(r, [1, 2] as const); return withShowcase(choice(r, x.ask(`${k}/${c[i]}`), [x.root, x.third, x.fifth][i], [x.root, x.third, x.fifth, x.outside], x.explain(k, c.join(' '), c[i], i)), chordClips([k, `${k}/${c[i]}`])) },
        symbol: (r) => { const x = texts()['t-inversions'].questions.symbol; const k = pick(r, KEYS); const c = spellChord(k, ''); const i = pick(r, [1, 2] as const); return withShowcase(choice(r, x.ask(k, i), `${k}/${c[i]}`, [`${k}/${c[3 - i]}`, `${c[i]}/${k}`, `${c[3 - i]}/${k}`], x.explain(i, `${k}/${c[i]}`)), chordClips([k, `${k}/${c[i]}`])) },
        play: (r) => { const x = texts()['t-inversions'].questions.play; const k = pick(r, KEYS); const c = spellChord(k, ''); const i = pick(r, [1, 2]); const s = [...c.slice(i), ...c.slice(0, i)]; return { t: 'keyboard', question: x.ask(`${k}/${c[i]}`), target: s.map(pitch), order: true, explain: x.explain(c.join(' '), s.join(' ')) } },
        'bass-line': (r) => { const x = texts()['t-inversions'].questions['bass-line']; const s = spellScale(pick(r, ['C', 'G', 'D', 'F', 'A']), 'major'); const bass = [s[0], s[6], s[5], s[4]]; const chords = [s[0], `${s[4]}/${s[6]}`, `${s[5]}m`, `${s[0]}/${s[4]}`]; return withShowcase({ t: 'build', question: x.ask(chords.join(', ')), pieces: shuffle(r, bass), answer: bass, explain: x.explain(bass.join(' ')) }, chordClips(chords)) },
        listen: (r) => { const x = texts()['t-inversions'].questions.listen; const m = int(r, 57, 63); const moves = r() < 0.5; const upper = blockChord(m); return choice(r, x.ask, moves ? x.moved : x.same, [x.moved, x.same], moves ? x.explainMoved : x.explainSame, [[m - 12, ...upper], [moves ? m - 8 : m - 12, ...upper]], 0.9) },
      },
    },
  ],
}
