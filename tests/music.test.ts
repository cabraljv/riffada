import { describe, expect, it } from 'vitest'
import { chordNotes, noteMidi } from '../src/music/chart'
import { LIBRARY, OPEN, voicingFor, voicingMidi, voicings } from '../src/music/chords'
import { parseSheet } from '../src/music/cifra'
import { arrange } from '../src/music/simplify'
import { chordName, chordTones, parseChordName } from '../src/music/theory'
import { LESSONS } from '../src/data/curriculum'
import { SONGS } from '../src/data/songs'

const check = (name: string, frets: number[]) => {
  const c = parseChordName(name)!
  const tones = [...chordTones(c), ...(c.bass === null ? [] : [c.bass])]
  const heard = frets.flatMap((f, i) => (f < 0 ? [] : [(40 + [0, 5, 10, 15, 19, 24][i] + f) % 12]))
  for (const h of heard) expect(tones, `${name} ${frets}`).toContain(h)
  // A quinta pode faltar em algumas formas; as outras notas não.
  const fifth = (c.root + 7) % 12
  for (const t of tones) if (t !== fifth) expect(heard, `${name} ${frets}`).toContain(t)
  expect(heard[0], `baixo de ${name}`).toBe(c.bass ?? c.root)
}

describe('acordes', () => {
  it('lê nomes de cifra', () => {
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
    expect(parseChordName('Amor')).toBeNull()
    expect(parseChordName('Dado')).toBeNull()
  })
  it('toda posição aberta soa como o acorde do nome', () => {
    for (const [name, x] of Object.entries(OPEN)) check(name, x.frets)
  })
  it('toda forma móvel soa como o acorde do nome', () => {
    const roots = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']
    for (const r of roots) for (const q of ['', 'm', '7', 'm7', '7M', '5', '4', '2', '6', '°', 'm7(b5)', '+'])
      for (const x of voicings(r + q)) check(r + q, x.frets)
  })
  it('dedos e casas combinam', () => {
    for (const name of LIBRARY.flatMap((g) => g.acordes)) {
      const x = voicingFor(name)!
      expect(x, name).toBeTruthy()
      x.frets.forEach((f, i) => expect(x.fingers[i] > 0, `${name} corda ${6 - i}`).toBe(f > 0))
      const press = x.frets.map((f, i) => [x.fingers[i], f]).filter(([g]) => g > 0).sort((a, b) => a[0] - b[0])
      for (let i = 1; i < press.length; i++) expect(press[i][1], `${name}: dedo maior não fica atrás`).toBeGreaterThanOrEqual(press[i - 1][1])
    }
  })
  it('nome e leitura são inversos', () => {
    for (const n of ['C', 'F#m', 'Bb7', 'Eb7M', 'G5', 'D/F#', 'A4']) expect(chordName(parseChordName(n)!)).toBe(n)
  })
  it('voicingMidi segue a afinação', () => expect(voicingMidi(OPEN.E)).toEqual([40, 47, 52, 56, 59, 64]))
})

describe('conteúdo', () => {
  const charts = [
    ...LESSONS.flatMap((l) => l.steps.flatMap((s) => (s.t === 'tocar' ? [{ id: `${l.id}/${s.titulo}`, c: s.chart }] : []))),
    ...SONGS.map((s) => ({ id: s.id, c: s.chart })),
  ]
  it('ids não se repetem', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    expect(new Set(SONGS.map((s) => s.id)).size).toBe(SONGS.length)
  })
  it('todo chart é tocável', () => {
    for (const { id, c } of charts) {
      expect(c.events.length, id).toBeGreaterThan(0)
      expect(c.beats % c.meter, id).toBe(0)
      for (const e of c.events) {
        expect(e.notes.length, `${id} @${e.beat}`).toBeGreaterThan(0)
        expect(e.beat + e.dur, id).toBeLessThanOrEqual(c.beats + 1e-6)
        for (const n of e.notes) {
          expect(Number.isFinite(noteMidi(n)), id).toBe(true)
          expect(n.fret >= 0 && n.fret <= 22 && n.string >= 0 && n.string <= 5, id).toBe(true)
          expect(n.fret === 0, `${id} dedo em corda solta`).toBe(n.finger === 0)
        }
        const f = e.notes.filter((n) => n.fret > 0).map((n) => n.fret)
        if (f.length) expect(Math.max(...f) - Math.min(...f), id).toBeLessThanOrEqual(3)
      }
    }
  })
  it('riffs repetidos fecham o compasso', () => {
    for (const { id, c } of charts) {
      const last = c.events[c.events.length - 1]
      expect(c.beats - (last.beat + last.dur), id).toBeLessThan(1.01)
    }
  })
  it('nenhuma lição usa acorde que ainda não foi ensinado', () => {
    const known = new Set<string>()
    for (const l of LESSONS) {
      l.ensina?.forEach((c) => known.add(c))
      for (const s of l.steps) {
        if (s.t === 'acorde') known.add(s.acorde)
        const used = s.t === 'troca' ? s.acordes : s.t === 'tocar' ? s.chart.events.flatMap((e) => (e.chord ? [e.chord] : [])) : []
        for (const c of used) expect([...known], l.id).toContain(c)
      }
    }
  })
})

describe('cifra colada', () => {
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
  it('separa seções, acordes e letra', () => {
    expect(s.capo).toBe(2)
    expect(s.chords).toEqual(['G', 'D/F#', 'Em7', 'C9', 'D', 'Em', 'C'])
    expect(s.lines.filter((l) => l.kind === 'secao').map((l) => l.text)).toEqual(['Intro', 'Verso'])
    expect(s.lines.find((l) => l.text.startsWith('Primeira'))).toMatchObject({ chords: [{ col: 0, name: 'G' }, { col: 13, name: 'D' }] })
  })
  it('lê a tablatura no tempo certo', () => {
    expect(s.tabs.map((t) => t.nome)).toEqual(['Tablatura'])
    expect(parseSheet(`[Solo]\n${text.slice(text.indexOf('E|'))}`)).toMatchObject({ lines: [], tabs: [{ nome: 'Solo' }] })
    const e = s.tabs[0].events
    expect(e.map((x) => [x.beat, x.notes[0].string, x.notes[0].fret])).toEqual([
      [0, 1, 7], [0.5, 1, 9], [1, 2, 7], [1.5, 2, 9], [2, 3, 9], [2.5, 3, 7], [3, 2, 9], [3.5, 2, 7],
    ])
  })
  it('escolhe os dedos pela posição da mão', () => {
    expect(s.tabs[0].events.map((e) => e.notes[0].finger)).toEqual([1, 3, 1, 3, 3, 1, 3, 1])
    const move = parseSheet('e|-0-3-5-8-3-|\nB|-----------|\nG|-----------|\nD|-----------|\nA|-----------|\nE|-----------|')
    expect(move.tabs[0].events.map((e) => e.notes[0].finger)).toEqual([0, 1, 3, 4, 1])
  })
  it('não confunde letra com acorde', () => {
    const t = parseSheet('E agora eu vou\nA gente some')
    expect(t.chords).toEqual([])
  })
})

describe('modo fácil', () => {
  it('troca pestanas por acordes abertos com capotraste, no mesmo tom', () => {
    const a = arrange(['F#m', 'D', 'A', 'E', 'Bm'], 'facil', { known: ['Em', 'G', 'C', 'D', 'Am'], useCapo: true })
    expect(a.capo).toBe(2)
    expect(a.map).toMatchObject({ 'F#m': 'Em', D: 'C', A: 'G', E: 'D', Bm: 'Am' })
  })
  it('sem capotraste informa quanto mudou o tom', () => {
    const a = arrange(['F#m', 'D', 'A', 'E'], 'facil', { known: ['Em', 'G', 'C', 'D'], useCapo: false })
    expect(a).toMatchObject({ capo: 0, shift: -2 })
  })
  it('power chord mantém a tônica', () => {
    expect(arrange(['F#m', 'Bb7'], 'power', { known: [], useCapo: false }).map).toEqual({ 'F#m': 'F#5', Bb7: 'Bb5' })
    expect(arrange(['G'], 'power', { known: [], useCapo: false, sheetCapo: 2 }).map).toEqual({ G: 'A5' })
  })
  it('chordNotes não inclui cordas mudas', () => expect(chordNotes('D')).toHaveLength(4))
})
