/** Teoria em números: notas são inteiros de 0 a 11, e somar é andar no relógio de 12. */
export const mod12 = (n: number) => ((n % 12) + 12) % 12

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const NATURAL = [0, 2, 4, 5, 7, 9, 11]
export const SPOKEN: Record<string, string> = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' }

export const pitch = (name: string) => mod12(NATURAL[LETTERS.indexOf(name[0])] + [...name].slice(1).reduce((s, c) => s + (c === '♯' ? 1 : -1), 0))
export const spoken = (name: string) => SPOKEN[name[0]] + (name.slice(1).includes('♯') ? ' sustenido' : name.slice(1).includes('♭') ? ' bemol' : '')

export type ScaleId = 'major' | 'minor' | 'penta-major' | 'penta-minor' | 'harmonic' | 'melodic' | 'dorian' | 'phrygian' | 'lydian' | 'mixolydian' | 'locrian' | 'blues'
/** `passos` em semitons; `letras` diz quantas letras avança em cada passo (para grafar certo). */
export const SCALES: Record<ScaleId, { name: string; steps: number[]; letters: number[]; mood: string }> = {
  major: { name: 'Maior', steps: [2, 2, 1, 2, 2, 2, 1], letters: [1, 1, 1, 1, 1, 1, 1], mood: 'Aberta e luminosa. É a régua com que se mede todo o resto.' },
  minor: { name: 'Menor natural', steps: [2, 1, 2, 2, 1, 2, 2], letters: [1, 1, 1, 1, 1, 1, 1], mood: 'Sombria. A casa do rock pesado e das baladas tristes.' },
  'penta-major': { name: 'Pentatônica maior', steps: [2, 2, 3, 2, 3], letters: [1, 1, 2, 1, 2], mood: 'A maior sem as duas notas que brigam. Country, soul e refrões.' },
  'penta-minor': { name: 'Pentatônica menor', steps: [3, 2, 2, 3, 2], letters: [2, 1, 1, 2, 1], mood: 'Cinco notas que sempre funcionam. Quase todo solo de rock.' },
  blues: { name: 'Blues', steps: [3, 2, 1, 1, 3, 2], letters: [2, 1, 1, 0, 2, 1], mood: 'A pentatônica menor com uma nota "suja" no meio.' },
  harmonic: { name: 'Menor harmônica', steps: [2, 1, 2, 2, 1, 3, 1], letters: [1, 1, 1, 1, 1, 1, 1], mood: 'Tem um salto de 3 no fim. Som neoclássico e oriental.' },
  melodic: { name: 'Menor melódica', steps: [2, 1, 2, 2, 2, 2, 1], letters: [1, 1, 1, 1, 1, 1, 1], mood: 'Começa triste e termina quase maior. Jazz e metal progressivo.' },
  dorian: { name: 'Dórico', steps: [2, 1, 2, 2, 2, 1, 2], letters: [1, 1, 1, 1, 1, 1, 1], mood: 'Menor com um raio de sol. Rock clássico e funk.' },
  phrygian: { name: 'Frígio', steps: [1, 2, 2, 2, 1, 2, 2], letters: [1, 1, 1, 1, 1, 1, 1], mood: 'Começa com um semitom. Tenso, flamenco e thrash metal.' },
  lydian: { name: 'Lídio', steps: [2, 2, 2, 1, 2, 2, 1], letters: [1, 1, 1, 1, 1, 1, 1], mood: 'Maior e flutuante. Trilha de filme espacial.' },
  mixolydian: { name: 'Mixolídio', steps: [2, 2, 1, 2, 2, 1, 2], letters: [1, 1, 1, 1, 1, 1, 1], mood: 'Maior com atitude. Hard rock e baião.' },
  locrian: { name: 'Lócrio', steps: [1, 2, 2, 1, 2, 2, 2], letters: [1, 1, 1, 1, 1, 1, 1], mood: 'Instável, nunca descansa. Metal extremo.' },
}

/** Notas da escala como números, sem repetir a tônica no fim. */
export const scalePitches = (root: number, id: ScaleId) => {
  let p = root
  return SCALES[id].steps.map((s) => {
    const now = mod12(p)
    p += s
    return now
  })
}

/** Nomes certos: cada letra aparece uma vez (Fá maior tem Si♭, nunca Lá♯). */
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

/** Acordes tirados de uma escala: qual delas e quantas notas, de terça em terça. A chave é o que vem depois da tônica na cifra. */
const CHORDS = {
  '': ['major', 3], m: ['minor', 3], '°': ['locrian', 3], 'maj7': ['major', 4], '7': ['mixolydian', 4], m7: ['minor', 4], 'm7♭5': ['locrian', 4],
} as const
export type ChordTail = keyof typeof CHORDS
/** Notas do acorde com a grafia certa: E7 tem G♯, nunca A♭. */
export const spellChord = (root: string, tail: ChordTail) => {
  const [id, n] = CHORDS[tail]
  return Array.from({ length: n }, (_, i) => spellScale(root, id)[i * 2])
}
/** Distância de cada nota até a tônica, em semitons. */
export const chordOffsets = (tail: ChordTail) => spellChord('C', tail).map(pitch)
/** O que cada degrau da escala maior ganha quando o acorde tem quatro notas. */
export const SEVENTHS: ChordTail[] = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7♭5']
/** O acorde que puxa para esta tônica: maior com sétima, uma quinta acima. */
export const dominantOf = (root: string) => `${spellScale(root, 'major')[4]}7`

/** Círculo das quintas: de Dó, somando 7. Negativo anda para os bemóis. */
export const FIFTHS = ['G♭', 'D♭', 'A♭', 'E♭', 'B♭', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F♯']
export const MAJOR_KEYS = FIFTHS.slice(1)
export const accidentals = (key: string) => FIFTHS.indexOf(key) - FIFTHS.indexOf('C')
export const relativeMinor = (major: string) => spellScale(major, 'major')[5]

export const DEGREES = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']
const TRIADS = ['', 'm', 'm', '', '', 'm', '°']
/** Campo harmônico maior: um acorde em cima de cada nota da escala. */
export const harmonicField = (key: string) => spellScale(key, 'major').map((n, i) => n + TRIADS[i])

export const INTERVALS = [
  'uníssono', 'segunda menor', 'segunda maior', 'terça menor', 'terça maior', 'quarta justa', 'trítono', 'quinta justa', 'sexta menor', 'sexta maior', 'sétima menor', 'sétima maior', 'octave',
]
export const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']

export const frequency = (semisFromA4: number) => 440 * 2 ** (semisFromA4 / 12)
/** Quantos passos de `k` até voltar ao começo no relógio de 12. */
export const orbit = (k: number) => {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  return 12 / gcd(12, mod12(k) || 12)
}
