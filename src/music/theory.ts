/** Convenção: índice 0 = 6ª corda (Mi grave) … índice 5 = 1ª corda (Mi agudo). */
export const TUNING = [40, 45, 50, 55, 59, 64]
export const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e']
export const STRING_SPOKEN = ['Mi grave', 'Lá', 'Ré', 'Sol', 'Si', 'Mi agudo']
export const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

export const midiToFreq = (m: number) => 440 * 2 ** ((m - 69) / 12)
export const freqToMidi = (f: number) => 69 + 12 * Math.log2(f / 440)
export const noteName = (midi: number) => NOTES[((Math.round(midi) % 12) + 12) % 12]
/** Número da corda como o guitarrista fala: 1 a 6. */
export const stringNumber = (index: number) => 6 - index

export type Quality =
  | 'maj' | 'm' | '7' | 'm7' | 'maj7' | '5' | 'sus4' | 'sus2' | 'add9' | '6' | 'm6' | 'mM7' | 'dim7' | 'm7b5' | 'aug'

export const INTERVALS: Record<Quality, number[]> = {
  maj: [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  '5': [0, 7],
  sus4: [0, 5, 7],
  sus2: [0, 2, 7],
  add9: [0, 2, 4, 7],
  '6': [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  mM7: [0, 3, 7, 11],
  dim7: [0, 3, 6, 9],
  m7b5: [0, 3, 6, 10],
  aug: [0, 4, 8],
}

const SUFFIX: Record<Quality, string> = {
  maj: '', m: 'm', '7': '7', m7: 'm7', maj7: 'maj7', '5': '5', sus4: 'sus4', sus2: 'sus2',
  add9: 'add9', '6': '6', m6: 'm6', mM7: 'm(maj7)', dim7: 'dim7', m7b5: 'm7b5', aug: 'aug',
}

export type Chord = { root: number; quality: Quality; bass: number | null }

const ROOT = '([A-G])([#b♯♭]?)'
const TAIL = '((?:maj|min|dim|aug|sus|add|M|m|[0-9]|[#b♯♭+\\-°ºøΔ()/,])*)'
const CHORD_RE = new RegExp(`^${ROOT}${TAIL}$`)

const pc = (letter: string, acc: string) =>
  (PC[letter] + (acc === '#' || acc === '♯' ? 1 : acc === 'b' || acc === '♭' ? 11 : 0)) % 12

function quality(raw: string): Quality {
  const s = raw.replace(/[♯]/g, '#').replace(/[♭]/g, 'b').replace(/[\s,/]/g, '')
  if (/^(m7\(?b5\)?|m7\(?5-\)?|ø)/.test(s)) return 'm7b5'
  if (/^(dim|°|º)/.test(s)) return 'dim7'
  if (/^(aug|\+|\(?#5\)?|5\+)/.test(s)) return 'aug'
  if (/^(5)$/.test(s)) return '5'
  if (/^(7M|maj7|M7|7\+|Δ|maj9|9M|7\(?M)/.test(s)) return 'maj7'
  if (/^(m|min|-)\(?(7M|maj7|M7|7\+|Δ)/.test(s)) return 'mM7'
  if (/^(m|min)6(?!.*7)/.test(s)) return 'm6'
  if (/^(m|min|-)(?!aj)/.test(s)) return /7|9|11/.test(s) && !/add/.test(s) ? 'm7' : 'm'
  if (/(sus4|^4|sus$|7\(?4\)?|11)/.test(s)) return 'sus4'
  if (/(sus2|^2)/.test(s)) return 'sus2'
  // Nas cifras brasileiras "C9" quase sempre é o acorde com nona adicionada.
  if (/^(9|add9|\(?add9\)?|\(9\))$/.test(s)) return 'add9'
  if (s.startsWith('6')) return '6'
  if (/7|9|13/.test(s)) return '7'
  return 'maj'
}

function parseMain(name: string): Chord | null {
  const m = CHORD_RE.exec(name.trim())
  return m && { root: pc(m[1], m[2]), quality: quality(m[3]), bass: null }
}

/** Lê um nome de cifra ("F#m7", "C7M", "D/F#"). Devolve null se não for acorde. */
export function parseChordName(name: string): Chord | null {
  const slash = /^(.*)\/([A-G][#b♯♭]?)$/.exec(name.trim())
  if (!slash) return parseMain(name)
  const main = parseMain(slash[1])
  if (!main) return null
  return { ...main, bass: pc(slash[2][0], slash[2][1] ?? '') }
}

/** Grafia mais comum em cifras: Bb e Eb em vez de A# e D#. */
const ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']

export function chordName(c: Chord): string {
  const base = ROOTS[c.root] + SUFFIX[c.quality]
  return c.bass === null || c.bass === c.root ? base : `${base}/${ROOTS[c.bass]}`
}

/** How chord symbols are written. Brazilian chord sheets say F7M, D4 and B° where the rest of the world says Fmaj7, Dsus4 and Bdim7. */
export type Notation = 'international' | 'brazilian'
const BRAZILIAN: Record<string, string> = { maj7: '7M', sus4: '4', sus2: '2', add9: '9', 'm(maj7)': 'm7M', dim7: '°', m7b5: 'm7(b5)', 'm7♭5': 'm7(♭5)', aug: '+' }
/** A chord name for the person to read. Names copied from someone's chord sheet, like "Bb7(9)", stay as they came. */
export function chordLabel(name: string, notation: Notation): string {
  if (notation === 'international') return name
  const m = /^([A-G][#b♯♭]?)([^/]*)(\/.*)?$/.exec(name)
  return m ? m[1] + (BRAZILIAN[m[2]] ?? m[2]) + (m[3] ?? '') : name
}

/** Muda o tom só no nome: "C9(11+)" sobe para "D9(11+)", com tudo que a cifra dizia. */
export function transposeName(name: string, semis: number): string {
  const c = parseChordName(name)
  if (!c || semis % 12 === 0) return name
  const t = transpose(c, semis)
  const body = name.trim().replace(/\/[A-G][#b♯♭]?$/, '').replace(/^[A-G][#b♯♭]?/, '')
  return `${ROOTS[t.root]}${body}${t.bass === null ? '' : `/${ROOTS[t.bass]}`}`
}

export const transpose = (c: Chord, semis: number): Chord => ({
  ...c,
  root: (c.root + semis + 120) % 12,
  bass: c.bass === null ? null : (c.bass + semis + 120) % 12,
})

export const chordTones = (c: Chord) => INTERVALS[c.quality].map((i) => (c.root + i) % 12)

const SPOKEN_ROOT = ['Dó', 'Dó sustenido', 'Ré', 'Mi bemol', 'Mi', 'Fá', 'Fá sustenido', 'Sol', 'Sol sustenido', 'Lá', 'Si bemol', 'Si']
/** Nome da nota por extenso, para ler em voz alta. */
export const spokenNote = (midi: number) => SPOKEN_ROOT[((midi % 12) + 12) % 12]
const SPOKEN_QUALITY: Record<Quality, string> = {
  maj: 'major', m: 'minor', '7': 'com sétima', m7: 'menor com sétima', maj7: 'com sétima maior',
  '5': 'power chord', sus4: 'com quarta', sus2: 'com segunda', add9: 'com nona', '6': 'com sexta', m6: 'menor com sexta', mM7: 'menor com sétima maior',
  dim7: 'diminuto', m7b5: 'meio-diminuto', aug: 'aumentado',
}
export function spokenChord(name: string): string {
  const c = parseChordName(name)
  if (!c) return name
  const base = `${SPOKEN_ROOT[c.root]} ${SPOKEN_QUALITY[c.quality]}`
  return c.bass === null ? base : `${base}, baixo em ${SPOKEN_ROOT[c.bass]}`
}

/** Tom mais provável pelos acordes: quantos cabem na escala, com peso para o primeiro e o último. */
export function guessKey(names: string[]): Chord | null {
  const chords = names.map(parseChordName).filter((c): c is Chord => !!c)
  if (!chords.length) return null
  const minorish = (q: Quality) => q === 'm' || q === 'm7' || q === 'm6' || q === 'mM7' || q === 'm7b5'
  let best: Chord | null = null
  let top = -Infinity
  for (let root = 0; root < 12; root++) {
    for (const quality of ['maj', 'm'] as const) {
      const rel = quality === 'm' ? (root + 3) % 12 : root
      const fits: Record<number, 'maj' | 'm'> = { 0: 'maj', 2: 'm', 4: 'm', 5: 'maj', 7: 'maj', 9: 'm' }
      let score = 0
      chords.forEach((c, i) => {
        const d = (c.root - rel + 12) % 12
        const m = minorish(c.quality)
        if (fits[d] && (c.quality === '5' || (fits[d] === 'm') === m)) score += 1
        else if (quality === 'm' && c.root === (root + 7) % 12 && !m) score += 0.6
        else score -= 0.6
        if (c.root === root && (c.quality === '5' || m === (quality === 'm'))) score += i === 0 ? 1.4 : i === chords.length - 1 ? 1 : 0.15
      })
      if (score > top + 1e-9) {
        top = score
        best = { root, quality, bass: null }
      }
    }
  }
  return best
}
