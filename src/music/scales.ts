/** Theory in numbers: notes are integers from 0 to 11, and adding is moving around the clock of 12. */
export const mod12 = (n: number) => ((n % 12) + 12) % 12

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const NATURAL = [0, 2, 4, 5, 7, 9, 11]

export const pitch = (name: string) => mod12(NATURAL[LETTERS.indexOf(name[0])] + [...name].slice(1).reduce((s, c) => s + (c === '♯' ? 1 : -1), 0))

export type ScaleId = 'major' | 'minor' | 'penta-major' | 'penta-minor' | 'harmonic' | 'melodic' | 'dorian' | 'phrygian' | 'lydian' | 'mixolydian' | 'locrian' | 'blues'
/** `steps` in semitones; `letters` tells how many letters each step moves (to spell it right). */
export const SCALES: Record<ScaleId, { steps: number[]; letters: number[] }> = {
  major: { steps: [2, 2, 1, 2, 2, 2, 1], letters: [1, 1, 1, 1, 1, 1, 1] },
  minor: { steps: [2, 1, 2, 2, 1, 2, 2], letters: [1, 1, 1, 1, 1, 1, 1] },
  'penta-major': { steps: [2, 2, 3, 2, 3], letters: [1, 1, 2, 1, 2] },
  'penta-minor': { steps: [3, 2, 2, 3, 2], letters: [2, 1, 1, 2, 1] },
  blues: { steps: [3, 2, 1, 1, 3, 2], letters: [2, 1, 1, 0, 2, 1] },
  harmonic: { steps: [2, 1, 2, 2, 1, 3, 1], letters: [1, 1, 1, 1, 1, 1, 1] },
  melodic: { steps: [2, 1, 2, 2, 2, 2, 1], letters: [1, 1, 1, 1, 1, 1, 1] },
  dorian: { steps: [2, 1, 2, 2, 2, 1, 2], letters: [1, 1, 1, 1, 1, 1, 1] },
  phrygian: { steps: [1, 2, 2, 2, 1, 2, 2], letters: [1, 1, 1, 1, 1, 1, 1] },
  lydian: { steps: [2, 2, 2, 1, 2, 2, 1], letters: [1, 1, 1, 1, 1, 1, 1] },
  mixolydian: { steps: [2, 2, 1, 2, 2, 1, 2], letters: [1, 1, 1, 1, 1, 1, 1] },
  locrian: { steps: [1, 2, 2, 1, 2, 2, 2], letters: [1, 1, 1, 1, 1, 1, 1] },
}

/** Notes of the scale as numbers, without repeating the root at the end. */
export const scalePitches = (root: number, id: ScaleId) => {
  let p = root
  return SCALES[id].steps.map((s) => {
    const now = mod12(p)
    p += s
    return now
  })
}

/** The right names: each letter appears once (F major has B♭, never A♯). */
export function spellScale(root: string, id: ScaleId): string[] {
  const { steps, letters } = SCALES[id]
  let letter = LETTERS.indexOf(root[0])
  let p = pitch(root)
  return steps.map((s, i) => {
    const natural = NATURAL[letter % 7]
    const diff = mod12(p - natural + 6) - 6
    const name = LETTERS[letter % 7] + (diff > 0 ? '♯'.repeat(diff) : '♭'.repeat(-diff))
    p += s
    letter += letters[i]
    return name
  })
}

/**
 * Chords taken from a scale: which one and how many notes, third by third. The key is what comes after the root in the
 * chord name.
 */
const CHORDS = {
  '': ['major', 3], m: ['minor', 3], '°': ['locrian', 3], 'maj7': ['major', 4], '7': ['mixolydian', 4], m7: ['minor', 4], 'm7♭5': ['locrian', 4],
} as const
export type ChordTail = keyof typeof CHORDS
/** Notes of the chord with the right spelling: E7 has G♯, never A♭. */
export const spellChord = (root: string, tail: ChordTail) => {
  const [id, n] = CHORDS[tail]
  return Array.from({ length: n }, (_, i) => spellScale(root, id)[i * 2])
}
/** Distance from each note to the root, in semitones. */
export const chordOffsets = (tail: ChordTail) => spellChord('C', tail).map(pitch)
/** What each degree of the major scale gains when the chord has four notes. */
export const SEVENTHS: ChordTail[] = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7♭5']
/** The chord that pulls toward this root: major with a seventh, a fifth above. */
export const dominantOf = (root: string) => `${spellScale(root, 'major')[4]}7`

/** Circle of fifths: from C, adding 7. Negative moves toward the flats. */
export const FIFTHS = ['G♭', 'D♭', 'A♭', 'E♭', 'B♭', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F♯']
export const MAJOR_KEYS = FIFTHS.slice(1)
export const accidentals = (key: string) => FIFTHS.indexOf(key) - FIFTHS.indexOf('C')
export const relativeMinor = (major: string) => spellScale(major, 'major')[5]

export const DEGREES = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']
const TRIADS = ['', 'm', 'm', '', '', 'm', '°']
/** Harmonic field of the major scale: one chord on top of each note. */
export const harmonicField = (key: string) => spellScale(key, 'major').map((n, i) => n + TRIADS[i])

export const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']

export const frequency = (semisFromA4: number) => 440 * 2 ** (semisFromA4 / 12)
/** How many steps of `k` until you are back at the start on the clock of 12. */
export const orbit = (k: number) => {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  return 12 / gcd(12, mod12(k) || 12)
}
