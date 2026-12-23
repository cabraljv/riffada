/** Teoria em números: notas são inteiros de 0 a 11, e somar é andar no relógio de 12. */
export const mod12 = (n: number) => ((n % 12) + 12) % 12

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const NATURAL = [0, 2, 4, 5, 7, 9, 11]
export const SPOKEN: Record<string, string> = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' }

export const pitch = (name: string) => mod12(NATURAL[LETTERS.indexOf(name[0])] + [...name.slice(1)].reduce((s, c) => s + (c === '♯' ? 1 : -1), 0))
export const spoken = (name: string) => SPOKEN[name[0]] + (name.slice(1).includes('♯') ? ' sustenido' : name.slice(1).includes('♭') ? ' bemol' : '')

export type ScaleId = 'maior' | 'menor' | 'penta-maior' | 'penta-menor' | 'harmonica' | 'melodica' | 'dorico' | 'frigio' | 'lidio' | 'mixolidio' | 'locrio' | 'blues'
/** `passos` em semitons; `letras` diz quantas letras avança em cada passo (para grafar certo). */
export const SCALES: Record<ScaleId, { nome: string; passos: number[]; letras: number[]; clima: string }> = {
  maior: { nome: 'Maior', passos: [2, 2, 1, 2, 2, 2, 1], letras: [1, 1, 1, 1, 1, 1, 1], clima: 'Aberta e luminosa. É a régua com que se mede todo o resto.' },
  menor: { nome: 'Menor natural', passos: [2, 1, 2, 2, 1, 2, 2], letras: [1, 1, 1, 1, 1, 1, 1], clima: 'Sombria. A casa do rock pesado e das baladas tristes.' },
  'penta-maior': { nome: 'Pentatônica maior', passos: [2, 2, 3, 2, 3], letras: [1, 1, 2, 1, 2], clima: 'A maior sem as duas notas que brigam. Country, soul e refrões.' },
  'penta-menor': { nome: 'Pentatônica menor', passos: [3, 2, 2, 3, 2], letras: [2, 1, 1, 2, 1], clima: 'Cinco notas que sempre funcionam. Quase todo solo de rock.' },
  blues: { nome: 'Blues', passos: [3, 2, 1, 1, 3, 2], letras: [2, 1, 1, 0, 2, 1], clima: 'A pentatônica menor com uma nota "suja" no meio.' },
  harmonica: { nome: 'Menor harmônica', passos: [2, 1, 2, 2, 1, 3, 1], letras: [1, 1, 1, 1, 1, 1, 1], clima: 'Tem um salto de 3 no fim. Som neoclássico e oriental.' },
  melodica: { nome: 'Menor melódica', passos: [2, 1, 2, 2, 2, 2, 1], letras: [1, 1, 1, 1, 1, 1, 1], clima: 'Começa triste e termina quase maior. Jazz e metal progressivo.' },
  dorico: { nome: 'Dórico', passos: [2, 1, 2, 2, 2, 1, 2], letras: [1, 1, 1, 1, 1, 1, 1], clima: 'Menor com um raio de sol. Rock clássico e funk.' },
  frigio: { nome: 'Frígio', passos: [1, 2, 2, 2, 1, 2, 2], letras: [1, 1, 1, 1, 1, 1, 1], clima: 'Começa com um semitom. Tenso, flamenco e thrash metal.' },
  lidio: { nome: 'Lídio', passos: [2, 2, 2, 1, 2, 2, 1], letras: [1, 1, 1, 1, 1, 1, 1], clima: 'Maior e flutuante. Trilha de filme espacial.' },
  mixolidio: { nome: 'Mixolídio', passos: [2, 2, 1, 2, 2, 1, 2], letras: [1, 1, 1, 1, 1, 1, 1], clima: 'Maior com atitude. Hard rock e baião.' },
  locrio: { nome: 'Lócrio', passos: [1, 2, 2, 1, 2, 2, 2], letras: [1, 1, 1, 1, 1, 1, 1], clima: 'Instável, nunca descansa. Metal extremo.' },
}

/** Notas da escala como números, sem repetir a tônica no fim. */
export const scalePitches = (root: number, id: ScaleId) => {
  let p = root
  return SCALES[id].passos.map((s) => {
    const now = mod12(p)
    p += s
    return now
  })
}

/** Nomes certos: cada letra aparece uma vez (Fá maior tem Si♭, nunca Lá♯). */
export function spellScale(root: string, id: ScaleId): string[] {
  const { passos, letras } = SCALES[id]
  let letter = LETTERS.indexOf(root[0])
  let p = pitch(root)
  return passos.map((s, i) => {
    const natural = NATURAL[letter % 7]
    const diff = mod12(p - natural + 6) - 6
    const name = LETTERS[letter % 7] + (diff > 0 ? '♯'.repeat(diff) : '♭'.repeat(-diff))
    p += s
    letter += letras[i]
    return name
  })
}

/** Acordes tirados de uma escala: qual delas e quantas notas, de terça em terça. A chave é o que vem depois da tônica na cifra. */
const CHORDS = {
  '': ['maior', 3], m: ['menor', 3], '°': ['locrio', 3], '7M': ['maior', 4], '7': ['mixolidio', 4], m7: ['menor', 4], 'm7(♭5)': ['locrio', 4],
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
export const SEVENTHS: ChordTail[] = ['7M', 'm7', 'm7', '7M', '7', 'm7', 'm7(♭5)']
/** O acorde que puxa para esta tônica: maior com sétima, uma quinta acima. */
export const dominantOf = (root: string) => `${spellScale(root, 'maior')[4]}7`

/** Círculo das quintas: de Dó, somando 7. Negativo anda para os bemóis. */
export const FIFTHS = ['G♭', 'D♭', 'A♭', 'E♭', 'B♭', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F♯']
export const MAJOR_KEYS = FIFTHS.slice(1)
export const accidentals = (key: string) => FIFTHS.indexOf(key) - FIFTHS.indexOf('C')
export const relativeMinor = (major: string) => spellScale(major, 'maior')[5]

export const DEGREES = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']
const TRIADS = ['', 'm', 'm', '', '', 'm', '°']
/** Campo harmônico maior: um acorde em cima de cada nota da escala. */
export const harmonicField = (key: string) => spellScale(key, 'maior').map((n, i) => n + TRIADS[i])

export const INTERVALS = [
  'uníssono', 'segunda menor', 'segunda maior', 'terça menor', 'terça maior', 'quarta justa', 'trítono', 'quinta justa', 'sexta menor', 'sexta maior', 'sétima menor', 'sétima maior', 'oitava',
]
export const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']

export const frequency = (semisFromA4: number) => 440 * 2 ** (semisFromA4 / 12)
/** Quantos passos de `k` até voltar ao começo no relógio de 12. */
export const orbit = (k: number) => {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  return 12 / gcd(12, mod12(k) || 12)
}
