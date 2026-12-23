import { chordName, parseChordName, TUNING, type Quality } from './theory'

export type Barre = { fret: number; from: number; to: number }
/** frets: -1 = not played, 0 = open. fingers: 0 = none, 1 = index, up to 4 = pinky. */
export type Voicing = { frets: number[]; fingers: number[]; barre?: Barre }

const v = (frets: string, fingers: string, barre?: Barre): Voicing => ({
  frets: [...frets].map((c) => (c === 'x' ? -1 : Number(c))),
  fingers: [...fingers].map(Number),
  ...(barre ? { barre } : {}),
})

/** Open positions, the first ones everybody learns. */
export const OPEN: Record<string, Voicing> = {
  C: v('x32010', '032010'),
  'C/G': v('332010', '342010'),
  C7: v('x32310', '032410'),
  Cadd9: v('x32033', '021034'),
  Cmaj7: v('x32000', '032000'),
  D: v('xx0232', '000132'),
  Am6: v('x02212', '002314'),
  'Am(maj7)': v('x02110', '003120'),
  Dm6: v('xx0201', '000201'),
  'Dm(maj7)': v('xx0221', '000231'),
  Em6: v('022020', '012030'),
  'Em(maj7)': v('021000', '021000'),
  Dm: v('xx0231', '000231'),
  D7: v('xx0212', '000213'),
  Dm7: v('xx0211', '000211', { fret: 1, from: 4, to: 5 }),
  Dsus4: v('xx0233', '000134'),
  Dsus2: v('xx0230', '000130'),
  'D/F#': v('2x0232', '100243'),
  E: v('022100', '023100'),
  Em: v('022000', '023000'),
  E7: v('020100', '020100'),
  Em7: v('020000', '020000'),
  Esus4: v('022200', '023400'),
  G: v('320003', '210003'),
  G7: v('320001', '320001'),
  'G/B': v('x20003', '020003'),
  A: v('x02220', '001230'),
  Am: v('x02210', '002310'),
  A7: v('x02020', '002030'),
  Am7: v('x02010', '002010'),
  Asus4: v('x02230', '001240'),
  Asus2: v('x02200', '001200'),
  B7: v('x21202', '021304'),
  Fmaj7: v('xx3210', '003210'),
  E5: v('022xxx', '012000'),
  A5: v('x022xx', '001200'),
  D5: v('xx023x', '000120'),
}

type Shape = { frets: (number | null)[]; fingers: number[]; barre?: [number, number] }
const _ = null
/** Movable shapes: numbers relative to the fret of the root. */
const E_SHAPE: Partial<Record<Quality, Shape>> = {
  maj: { frets: [0, 2, 2, 1, 0, 0], fingers: [1, 3, 4, 2, 1, 1], barre: [0, 5] },
  m: { frets: [0, 2, 2, 0, 0, 0], fingers: [1, 3, 4, 1, 1, 1], barre: [0, 5] },
  '7': { frets: [0, 2, 0, 1, 0, 0], fingers: [1, 3, 1, 2, 1, 1], barre: [0, 5] },
  m7: { frets: [0, 2, 0, 0, 0, 0], fingers: [1, 3, 1, 1, 1, 1], barre: [0, 5] },
  maj7: { frets: [0, _, 1, 1, 0, _], fingers: [1, 0, 3, 4, 2, 0] },
  m6: { frets: [0, 2, 2, 0, 2, 0], fingers: [1, 2, 3, 1, 4, 1], barre: [0, 5] },
  mM7: { frets: [0, 2, 1, 0, 0, 0], fingers: [1, 3, 2, 1, 1, 1], barre: [0, 5] },
  sus4: { frets: [0, 2, 2, 2, 0, 0], fingers: [1, 2, 3, 4, 1, 1], barre: [0, 5] },
  '5': { frets: [0, 2, 2, _, _, _], fingers: [1, 3, 4, 0, 0, 0] },
}
const A_SHAPE: Partial<Record<Quality, Shape>> = {
  maj: { frets: [_, 0, 2, 2, 2, 0], fingers: [0, 1, 2, 3, 4, 1], barre: [1, 5] },
  m: { frets: [_, 0, 2, 2, 1, 0], fingers: [0, 1, 3, 4, 2, 1], barre: [1, 5] },
  '7': { frets: [_, 0, 2, 0, 2, 0], fingers: [0, 1, 3, 1, 4, 1], barre: [1, 5] },
  m7: { frets: [_, 0, 2, 0, 1, 0], fingers: [0, 1, 3, 1, 2, 1], barre: [1, 5] },
  maj7: { frets: [_, 0, 2, 1, 2, 0], fingers: [0, 1, 3, 2, 4, 1], barre: [1, 5] },
  mM7: { frets: [_, 0, 2, 1, 1, 0], fingers: [0, 1, 4, 2, 3, 1], barre: [1, 5] },
  sus4: { frets: [_, 0, 2, 2, 3, 0], fingers: [0, 1, 2, 3, 4, 1], barre: [1, 5] },
  sus2: { frets: [_, 0, 2, 2, 0, 0], fingers: [0, 1, 3, 4, 1, 1], barre: [1, 5] },
  '6': { frets: [_, 0, 2, 2, 2, 2], fingers: [0, 1, 3, 3, 3, 3], barre: [2, 5] },
  '5': { frets: [_, 0, 2, 2, _, _], fingers: [0, 1, 3, 4, 0, 0] },
  m7b5: { frets: [_, 0, 1, 0, 1, _], fingers: [0, 1, 3, 2, 4, 0] },
  dim7: { frets: [_, 0, 1, -1, 1, _], fingers: [0, 2, 3, 1, 4, 0] },
  aug: { frets: [_, 0, -1, -2, -2, _], fingers: [0, 3, 2, 1, 1, 0], barre: [3, 4] },
}

/** Qualities with no movable shape of their own fall back to the triad. */
const FALLBACK: Partial<Record<Quality, Quality>> = { add9: 'maj' }

function place(shape: Shape, root: number): Voicing | null {
  const lowest = Math.min(...shape.frets.filter((f): f is number => f !== null))
  let r = root
  while (r + lowest < 1) r += 12
  const frets = shape.frets.map((f) => (f === null ? -1 : f + r))
  const barreFret = shape.barre ? frets[shape.barre[0]] : 0
  return {
    frets,
    fingers: [...shape.fingers],
    ...(shape.barre ? { barre: { fret: barreFret, from: shape.barre[0], to: shape.barre[1] } } : {}),
  }
}

export const lowestFret = (x: Voicing) => Math.min(...x.frets.filter((f) => f > 0), 99)
export const highestFret = (x: Voicing) => Math.max(...x.frets)

/** Every known shape of the chord, from the easiest to the hardest. */
export function voicings(name: string): Voicing[] {
  const c = parseChordName(name)
  if (!c) return []
  const full = chordName(c)
  const noBass = chordName({ ...c, bass: null })
  const out: Voicing[] = []
  if (OPEN[full]) out.push(OPEN[full])
  else if (OPEN[noBass]) out.push(OPEN[noBass])
  const movable = [
    E_SHAPE[c.quality] && place(E_SHAPE[c.quality]!, (c.root - (TUNING[0] % 12) + 12) % 12),
    A_SHAPE[c.quality] && place(A_SHAPE[c.quality]!, (c.root - (TUNING[1] % 12) + 12) % 12),
  ].filter((x): x is Voicing => !!x && highestFret(x) <= 16)
  movable.sort((a, b) => lowestFret(a) - lowestFret(b))
  out.push(...movable)
  if (!out.length && FALLBACK[c.quality]) return voicings(chordName({ ...c, quality: FALLBACK[c.quality]!, bass: null }))
  return out
}

export const voicingFor = (name: string): Voicing | null => voicings(name)[0] ?? null

export const isOpenShape = (name: string) => {
  const c = parseChordName(name)
  return !!c && !!(OPEN[chordName(c)] ?? OPEN[chordName({ ...c, bass: null })])
}

export const voicingMidi = (x: Voicing) =>
  x.frets.map((f, i) => (f < 0 ? null : TUNING[i] + f))

/** How hard the chord is to build, from 1 (Em) to about 8 (full barre). */
export function chordDifficulty(name: string): number {
  const x = voicingFor(name)
  if (!x) return 9
  const pressed = new Set(x.fingers.filter((f, i) => f > 0 && x.frets[i] > 0)).size
  const used = x.frets.filter((f) => f > 0)
  const span = used.length ? Math.max(...used) - Math.min(...used) : 0
  const long = x.barre && x.barre.to - x.barre.from >= 3 ? 4 : x.barre ? 1.5 : 0
  return pressed * 0.7 + span * 0.5 + long
}

export type FingerStep = { finger: number; strings: number[]; fret: number; /** First and last string, when the finger lies across them. */ barre?: [number, number] }
/** How to build the chord, one finger at a time. */
export function fingerSteps(x: Voicing): FingerStep[] {
  const steps: FingerStep[] = []
  for (let f = 1; f <= 4; f++) {
    const strings = x.fingers.map((g, i) => (g === f && x.frets[i] > 0 ? i : -1)).filter((i) => i >= 0)
    if (!strings.length) continue
    const fret = x.frets[strings[0]]
    const isBarre = x.barre && x.fingers[x.barre.from] === f && x.barre.fret === fret && strings.length > 1
    steps.push({ finger: f, strings, fret, ...(isBarre ? { barre: [x.barre!.from, x.barre!.to] as [number, number] } : {}) })
  }
  return steps
}

/** The next chord in the order of the library, going around at the end. One that is not in it leads to the first. */
export function nextInLibrary(name: string): string {
  const all = LIBRARY.flatMap((g) => g.chords)
  return all[(all.indexOf(name) + 1) % all.length]
}

export const LIBRARY: { id: 'first' | 'power' | 'color' | 'barre'; chords: string[] }[] = [
  { id: 'first', chords: ['Em', 'E', 'Am', 'A', 'D', 'Dm', 'G', 'C'] },
  { id: 'power', chords: ['E5', 'F5', 'G5', 'A5', 'B5', 'C5', 'D5'] },
  { id: 'color', chords: ['E7', 'A7', 'D7', 'G7', 'C7', 'B7', 'Em7', 'Am7', 'Dm7', 'Cadd9', 'Dsus4', 'Dsus2', 'Asus2', 'Asus4', 'Esus4', 'Fmaj7', 'D/F#', 'G/B'] },
  { id: 'barre', chords: ['F', 'Fm', 'F#m', 'Gm', 'B', 'Bm', 'Bb', 'Cm', 'C#m', 'F#', 'G#m', 'Eb'] },
]
