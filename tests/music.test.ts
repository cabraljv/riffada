import { describe, expect, it } from 'vitest'
import { chordNotes, noteMidi, uniqueChords } from '../src/music/chart'
import { isOpenShape, LIBRARY, OPEN, voicingFor, voicingMidi, voicings } from '../src/music/chords'
import { layoutLine, parseSheet } from '../src/music/sheet'
import { arrange, nearest } from '../src/music/simplify'
import { chordName, chordTones, guessKey, parseChordName, transposeName } from '../src/music/theory'
import { LESSONS } from '../src/data/curriculum'
import { songById, SONGS } from '../src/data/songs'

const check = (name: string, frets: number[]) => {
  const c = parseChordName(name)!
  const tones = [...chordTones(c), ...(c.bass === null ? [] : [c.bass])]
  const heard = frets.flatMap((f, i) => (f < 0 ? [] : [(40 + [0, 5, 10, 15, 19, 24][i] + f) % 12]))
  for (const h of heard) expect(tones, `${name} ${frets}`).toContain(h)
  // Some shapes can leave out the fifth, but no other note.
  const fifth = (c.root + 7) % 12
  for (const t of tones) if (t !== fifth) expect(heard, `${name} ${frets}`).toContain(t)
  expect(heard[0], `bass of ${name}`).toBe(c.bass ?? c.root)
}

describe('chords', () => {
  // Both spellings on purpose: Brazilian sheets write C7M and G4 where others write Cmaj7 and Gsus4.
  it('reads the chord names of a sheet', () => {
    const q = (n: string) => parseChordName(n)?.quality
    expect(q('C7M')).toBe('maj7')
    expect(q('Cmaj7')).toBe('maj7')
    expect(q('F#m7')).toBe('m7')
    expect(q('Bm7(b5)')).toBe('m7b5')
    expect(q('C9')).toBe('add9')
    expect(q('D7(9)')).toBe('7')
    expect(q('G4')).toBe('sus4')
    expect(q('Ebm')).toBe('m')
    expect(q('Dsus2')).toBe('sus2')
    expect(q('A°')).toBe('dim7')
    expect(parseChordName('D/F#')?.bass).toBe(6)
    // Portuguese words that start like a chord.
    expect(parseChordName('Amor')).toBeNull()
    expect(parseChordName('Dado')).toBeNull()
  })
  it('every open shape sounds like the chord in its name', () => {
    for (const [name, x] of Object.entries(OPEN)) check(name, x.frets)
  })
  it('every movable shape sounds like the chord in its name', () => {
    const roots = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']
    for (const r of roots) for (const q of ['', 'm', '7', 'm7', '7M', '5', '4', '2', '6', '°', 'm7(b5)', '+', 'm6', 'm7M'])
      for (const x of voicings(r + q)) check(r + q, x.frets)
  })
  it('fingers and frets match', () => {
    for (const name of LIBRARY.flatMap((g) => g.chords)) {
      const x = voicingFor(name)!
      expect(x, name).toBeTruthy()
      x.frets.forEach((f, i) => expect(x.fingers[i] > 0, `${name} string ${6 - i}`).toBe(f > 0))
      const press = x.frets.map((f, i) => [x.fingers[i], f]).filter(([g]) => g > 0).sort((a, b) => a[0] - b[0])
      for (let i = 1; i < press.length; i++) expect(press[i][1], `${name}: a higher finger does not sit behind`).toBeGreaterThanOrEqual(press[i - 1][1])
    }
  })
  it('a minor with a major seventh or a sixth does not turn into another chord', () => {
    expect(['Am7M', 'Am(maj7)', 'Am7+', 'Am6', 'Am7', 'Am7(9)'].map((n) => parseChordName(n)?.quality)).toEqual(['mM7', 'mM7', 'mM7', 'm6', 'm7', 'm7'])
  })
  it('changing the key keeps everything the sheet said', () => {
    expect(['Am7M', 'C9(11+)', 'D/F#', 'Bb7(13)', 'G6/B', 'C#°', 'E4/7'].map((n) => transposeName(n, 2))).toEqual(['Bm7M', 'D9(11+)', 'E/G#', 'C7(13)', 'A6/C#', 'Eb°', 'F#4/7'])
    expect(transposeName('A#m7', 0)).toBe('A#m7')
  })
  it('writing and reading a name are inverses', () => {
    for (const n of ['C', 'F#m', 'Bb7', 'Ebmaj7', 'G5', 'D/F#', 'Asus4']) expect(chordName(parseChordName(n)!)).toBe(n)
  })
  it('voicingMidi follows the tuning', () => expect(voicingMidi(OPEN.E)).toEqual([40, 47, 52, 56, 59, 64]))
})

describe('content', () => {
  const charts = [
    ...LESSONS.flatMap((l) => l.steps.flatMap((s) => (s.t === 'play' ? [{ id: `${l.id}/${s.key}`, c: s.chart }] : []))),
    ...SONGS.map((s) => ({ id: s.id, c: s.chart })),
  ]
  it('ids do not repeat', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    expect(new Set(SONGS.map((s) => s.id)).size).toBe(SONGS.length)
  })
  it('every chart can be played', () => {
    for (const { id, c } of charts) {
      expect(c.events.length, id).toBeGreaterThan(0)
      expect(c.beats % c.meter, id).toBe(0)
      for (const e of c.events) {
        expect(e.notes.length, `${id} @${e.beat}`).toBeGreaterThan(0)
        expect(e.beat + e.dur, id).toBeLessThanOrEqual(c.beats + 1e-6)
        for (const n of e.notes) {
          expect(Number.isFinite(noteMidi(n)), id).toBe(true)
          expect(n.fret >= 0 && n.fret <= 22 && n.string >= 0 && n.string <= 5, id).toBe(true)
          expect(n.fret === 0, `${id} finger on an open string`).toBe(n.finger === 0)
        }
        const f = e.notes.filter((n) => n.fret > 0).map((n) => n.fret)
        if (f.length) expect(Math.max(...f) - Math.min(...f), id).toBeLessThanOrEqual(3)
      }
    }
  })
  it('repeated riffs fill the bar', () => {
    for (const { id, c } of charts) {
      const last = c.events[c.events.length - 1]
      expect(c.beats - (last.beat + last.dur), id).toBeLessThan(1.01)
    }
  })
  it('no lesson uses a chord that has not been taught yet', () => {
    const known = new Set<string>()
    for (const l of LESSONS) {
      l.teaches?.forEach((c) => known.add(c))
      for (const s of l.steps) {
        if (s.t === 'chord') known.add(s.chord)
        const used = s.t === 'change' ? s.chords : s.t === 'play' ? s.chart.events.flatMap((e) => (e.chord ? [e.chord] : [])) : []
        for (const c of used) expect([...known], l.id).toContain(c)
      }
    }
  })
})

describe('song list', () => {
  it('has songs for every level, mostly easy and medium', () => {
    const n = (level: number) => SONGS.filter((s) => s.level === level).length
    expect(SONGS.length).toBeGreaterThanOrEqual(50)
    expect(n(1)).toBeGreaterThanOrEqual(24)
    expect(n(2)).toBeGreaterThanOrEqual(16)
    expect(n(3)).toBeLessThanOrEqual(10)
  })
  it('a song still under copyright is only a chord progression', () => {
    for (const s of SONGS) {
      expect(s.chart.kind, s.id).toBe(s.type)
      if (s.rights !== 'commercial') continue
      expect(s.type, s.id).toBe('chords')
      expect(s.loop, s.id).toBe(true)
      for (const e of s.chart.events) expect(e.chord, `${s.id} @${e.beat}`).toBeTruthy()
    }
  })
  it('every chord has a shape on the guitar, and barre chords stay out of the easy level', () => {
    for (const s of SONGS) for (const c of uniqueChords(s.chart)) {
      expect(voicingFor(c), `${s.id}: ${c}`).toBeTruthy()
      if (s.level === 1) expect(isOpenShape(c), `${s.id}: ${c}`).toBe(true)
    }
  })
  it('the same title does not show up twice for one artist', () => {
    const keys = SONGS.map((s) => `${s.title} / ${s.artist}`.toLowerCase())
    expect(new Set(keys).size).toBe(keys.length)
  })
  it('the ids already in people\'s history still work', () => {
    for (const id of ['ode', 'happy-birthday', 'funeral-march', 'fifth-symphony', 'mountain-king', 'toccata', 'korobeiniki', 'rising-sun', 'amazing', 'que-pais', 'zombie', 'heavens-door', 'self-esteem'])
      expect(songById(id), id).toBeTruthy()
  })
})

// The sheets here are in Portuguese on purpose: it is what people paste from Brazilian sites.
describe('pasted chord sheet', () => {
  const text = `Tom: A
Capotraste na 2ª casa
[Intro] G  D/F#  Em7  C9

[Verso]
G            D
Primeira linha de teste
Em           C
Segunda linha de teste

E|-----------------|
B|-----------------|
G|---------9-7-----|
D|-----7-9-----9-7-|
A|-7-9-------------|
E|-----------------|
`
  const s = parseSheet(text)
  it('splits sections, chords and lyrics', () => {
    expect(s.capo).toBe(2)
    expect(s.chords).toEqual(['G', 'D/F#', 'Em7', 'C9', 'D', 'Em', 'C'])
    expect(s.lines.filter((l) => l.kind === 'section').map((l) => l.text)).toEqual(['Intro', 'Verso'])
    expect(s.lines.find((l) => l.text.startsWith('Primeira'))).toMatchObject({ chords: [{ col: 0, name: 'G' }, { col: 13, name: 'D' }] })
  })
  it('reads the tab on the right beats', () => {
    expect(s.tabs.map((t) => t.name)).toEqual(['Verso'])
    expect(parseSheet(`[Solo]\n${text.slice(text.indexOf('E|'))}`)).toMatchObject({ lines: [{ kind: 'section', text: 'Solo' }, { kind: 'tab', tab: 0 }], tabs: [{ name: 'Solo' }] })
    const e = s.tabs[0].events
    expect(e.map((x) => [x.beat, x.notes[0].string, x.notes[0].fret])).toEqual([
      [0, 1, 7], [0.5, 1, 9], [1, 2, 7], [1.5, 2, 9], [2, 3, 9], [2.5, 3, 7], [3, 2, 9], [3.5, 2, 7],
    ])
  })
  const emptyBars = ['e', 'B', 'G', 'D'].map((c) => `${c}|---------------------|`)
  const tab = (bass: string, pm = '') => parseSheet([pm, ...emptyBars, 'A|---------------------|', `E|${bass}|`].join('\n'))
  it('a two-digit fret does not delay the next note', () => {
    expect(tab('-0-0-12-0-0-11-0-0---').tabs[0].events.map((e) => e.beat)).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5])
    // Whoever already made up for it with fewer dashes comes out right too.
    expect(tab('-9--9--12-9--9--12---').tabs[0].events.map((e) => e.beat)).toEqual([0, 0.5, 1, 1.5, 2, 2.5])
  })
  it('P.M. mutes the notes below it, and does not become a lyric', () => {
    const s = tab('-0-0-3-0-0-5---------', '  P.M.   . .')
    expect(s.tabs[0].events.map((e) => e.tech === 'pm')).toEqual([true, true, false, true, true, false])
    expect(s.lines).toMatchObject([{ kind: 'tab', pm: '  P.M.   . .' }])
    expect(tab('-0-0-3-0-0-5---------', '  P.M.-----|').tabs[0].events.map((e) => e.tech === 'pm')).toEqual([true, true, true, true, true, false])
    // A stray mark far from the tab does not count.
    expect(parseSheet('P.M. . .\numa frase\n' + [...emptyBars, 'A|---------------------|', 'E|-0-0-3---------------|'].join('\n')).tabs[0].events.some((e) => e.tech)).toBe(false)
  })
  it('picks the fingers from the position of the hand', () => {
    expect(s.tabs[0].events.map((e) => e.notes[0].finger)).toEqual([1, 3, 1, 3, 3, 1, 3, 1])
    const move = parseSheet('e|-0-3-5-8-3-|\nB|-----------|\nG|-----------|\nD|-----------|\nA|-----------|\nE|-----------|')
    expect(move.tabs[0].events.map((e) => e.notes[0].finger)).toEqual([0, 1, 3, 4, 1])
  })
  it('reads the Cifra Club format: invisible characters, parts and stray lines', () => {
    const z = '\u200b'
    const row = (n: string, b: string) => `${n}|${b}| `
    const block = (b: string) => ['E', 'B', 'G', 'D', 'A', 'E'].map((n, i) => row(n, i === 4 ? b : '---------')).join('\n')
    const t = `${z}[Intro] Em  C7M  G6  D6(9)/F#\n\n${z}[Primeira Parte]\n\n${z}Em${z}       C7M\nUma linha qualquer\n\n[Tab - Solo]\n\nParte 1 de 2\n\n${row('E', '---------')}\n${block('-7-9-----')}\n\nParte 2 de 2\n\n${block('-5-3-----').replace(/\nE\|/, '\n\nE|')}`
    const p = parseSheet(t)
    expect(p.chords).toEqual(['Em', 'C7M', 'G6', 'D6(9)/F#'])
    expect(p.lines.map((l) => l.text)).toEqual(['Intro', '', 'Primeira Parte', 'Uma linha qualquer', 'Solo', '', ''])
    expect(p.tabs.map((x) => [x.name, x.events.map((e) => e.notes[0].fret)])).toEqual([['Solo', [7, 9, 5, 3]]])
    expect(p.tabs[0].events[2].beat).toBe(4)
  })
  it('reads the key it is given', () => {
    expect(parseSheet('Tom: F#m\nEm').key).toMatchObject({ root: 6, quality: 'm' })
    expect(parseSheet('Tom: A (forma dos acordes no tom de G)\nCapotraste na 2ª casa\nG D').capo).toBe(2)
    expect(parseSheet('Tomorrow never knows').key).toBeNull()
  })
  it('ties each chord to its syllable and lets the lyrics wrap between words', () => {
    const text = 'Uma linha de teste'
    const words = layoutLine(text, [{ col: 0, name: 'G' }, { col: 6, name: 'D' }, { col: 30, name: 'C' }, { col: 34, name: 'Am' }], 5)
    expect(words.flat().map((u) => u.text).join('')).toBe(text)
    expect(words.flat().flatMap((u) => (u.chord ? [[u.chord, u.index]] : []))).toEqual([['G', 5], ['D', 6], ['C', 7], ['Am', 8]])
    const word = words.find((w) => w.some((u) => u.chord === 'D'))!
    expect(word.map((u) => u.text.trim()).join('')).toBe('linha')
    expect(layoutLine('', [{ col: 0, name: 'G' }, { col: 4, name: 'D' }])).toHaveLength(2)
  })
  it('does not take lyrics for chords', () => {
    const t = parseSheet('E agora eu vou\nA gente some')
    expect(t.chords).toEqual([])
  })
})

describe('easy version', () => {
  it('swaps barre chords for open ones with a capo, in the same key', () => {
    const a = arrange(['F#m', 'D', 'A', 'E', 'Bm'], 'easy', { known: ['Em', 'G', 'C', 'D', 'Am'], useCapo: true })
    expect(a.capo).toBe(2)
    expect(a.map).toMatchObject({ 'F#m': 'Em', D: 'C', A: 'G', E: 'D', Bm: 'Am' })
  })
  it('without a capo, says how far the key moved', () => {
    const a = arrange(['F#m', 'D', 'A', 'E'], 'easy', { known: ['Em', 'G', 'C', 'D'], useCapo: false })
    expect(a).toMatchObject({ capo: 0, shift: -2 })
  })
  it('a power chord keeps the root', () => {
    expect(arrange(['F#m', 'Bb7'], 'power', { known: [], useCapo: false }).map).toEqual({ 'F#m': 'F#5', Bb7: 'Bb5' })
    expect(arrange(['G'], 'power', { known: [], useCapo: false, sheetCapo: 2 }).map).toEqual({ G: 'A5' })
  })
  it('stays in the key of the recording when the person already knows the simple chords', () => {
    const a = arrange(['Em', 'C7M', 'G6', 'D6(9)/F#', 'D9(11)/F#'], 'easy', { known: ['Em', 'C', 'G', 'D', 'Am'], useCapo: false })
    expect(a).toMatchObject({ shift: 0, capo: 0, shapes: ['Em', 'C', 'G', 'D'] })
  })
  it('changes the key', () => {
    const o = { known: [], useCapo: false }
    expect(arrange(['G', 'D/F#', 'Em'], 'original', { ...o, shift: 2 })).toMatchObject({ map: { G: 'A', 'D/F#': 'E/G#', Em: 'F#m' }, shift: 2, capo: 0 })
    expect(arrange(['Bb7(9)'], 'original', { ...o, shift: 12 }).map).toEqual({ 'Bb7(9)': 'Bb7(9)' })
    // With a capo, the key asked for is the one that sounds.
    const c = arrange(['Em', 'C', 'G', 'D'], 'easy', { known: ['Em', 'C', 'G', 'D'], useCapo: true, shift: 2 })
    expect(c).toMatchObject({ capo: 2, shift: 2, map: { Em: 'Em' } })
    expect(arrange(['Em'], 'easy', { ...o, shift: 1 })).toMatchObject({ map: { Em: 'Fm' }, shift: 1 })
    expect([-7, -5, 6, 7, 12].map(nearest)).toEqual([5, -5, 6, -5, 0])
  })
  it('finds the key from the chords', () => {
    const k = (s: string) => chordName(guessKey(s.split(' '))!)
    expect(k('G D Em C')).toBe('G')
    expect(k('Am F C G Am')).toBe('Am')
    expect(k('Em C G D')).toBe('Em')
    expect(k('A D E A')).toBe('A')
    expect(k('Dm Bb F C')).toBe('Dm')
    expect(k('Am Dm E7 Am')).toBe('Am')
    expect(guessKey([])).toBeNull()
  })
  it('chordNotes leaves out muted strings', () => expect(chordNotes('D')).toHaveLength(4))
})
