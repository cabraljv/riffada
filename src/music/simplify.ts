import type { Version } from '../types/save'
import { chordDifficulty, isOpenShape } from './chords'
import { chordName, parseChordName, transpose, transposeName, type Quality } from './theory'

export type Arrangement = {
  /** Nome na cifra → acorde que a pessoa faz com a mão. */
  map: Record<string, string>
  capo: number
  /** Diferença do tom que soa para o tom da gravação, em semitons (-5 a 6). */
  shift: number
  shapes: string[]
}
export type ArrangeOpts = {
  known: string[]
  useCapo: boolean
  sheetCapo?: number
  /** Tom escolhido pela pessoa, em semitons a partir da gravação. null deixa o app escolher. */
  shift?: number | null
}

const PLAIN: Record<Quality, Quality> = {
  maj: 'maj', m: 'm', '7': 'maj', m7: 'm', maj7: 'maj', '5': '5', sus4: 'maj', sus2: 'maj',
  add9: 'maj', '6': 'maj', m6: 'm', mM7: 'm', dim7: 'm', m7b5: 'm', aug: 'maj',
}

/** Leva qualquer distância para o caminho mais curto: -5 a 6. */
export const nearest = (semis: number) => ((((semis + 5) % 12) + 12) % 12) - 5

function build(names: string[], semis: number, plain: boolean, known: string[] = []): Record<string, string> {
  return Object.fromEntries(
    names.map((n) => {
      const c = parseChordName(n)
      if (!c) return [n, n]
      const t = transpose(c, semis)
      // No tom original mantém a grafia da cifra (Bb7(9) continua Bb7(9)).
      if (!plain) return [n, transposeName(n, semis)]
      const own = chordName({ ...t, bass: null })
      const simple = chordName({ root: t.root, quality: PLAIN[t.quality], bass: null })
      // O que a pessoa já sabe ganha; senão, um acorde com sétima aberto e fácil fica como está (E7, Em7…).
      if (known.includes(own) || known.includes(simple)) return [n, known.includes(own) ? own : simple]
      return [n, isOpenShape(own) && chordDifficulty(own) <= chordDifficulty(simple) ? own : simple]
    }),
  )
}

/**
 * Monta a versão da música. No modo fácil testa os tons possíveis, troca acordes
 * complicados por versões simples e dá preferência ao que a pessoa já sabe tocar.
 */
export function arrange(names: string[], mode: Version, o: ArrangeOpts): Arrangement {
  const base = o.sheetCapo ?? 0
  const want = o.shift ?? null
  const finish = (map: Record<string, string>, capo: number, shift: number): Arrangement => ({
    map, capo, shift, shapes: [...new Set(Object.values(map))],
  })
  if (mode === 'original') return finish(build(names, want ?? 0, false), base, nearest(want ?? 0))
  if (mode === 'power') {
    // Power chords são móveis: tocam no tom que soa, sem capotraste.
    const map = Object.fromEntries(names.map((n) => {
      const c = parseChordName(n)
      return [n, c ? chordName({ root: (c.root + base + (want ?? 0) + 24) % 12, quality: '5', bass: null }) : n]
    }))
    return finish(map, 0, nearest(want ?? 0))
  }
  let best: Arrangement | null = null
  let bestCost = Infinity
  const consider = (semis: number, capo: number, shift: number, penalty: number) => {
    const map = build(names, semis, true, o.known)
    const cost = penalty + [...new Set(Object.values(map))].reduce((sum, s) => sum + (o.known.includes(s) ? 0.3 : chordDifficulty(s) + 0.5), 0)
    if (cost < bestCost - 1e-9) {
      bestCost = cost
      best = finish(map, capo, nearest(shift))
    }
  }
  if (o.useCapo) for (let capo = 0; capo <= 7; capo++) consider(base + (want ?? 0) - capo, capo, want ?? 0, capo * 0.12)
  else if (want !== null) consider(base + want, 0, want, 0)
  else for (let shift = -5; shift <= 6; shift++) consider(base + shift, 0, shift, shift ? 1.5 + Math.abs(shift) * 0.12 : 0)
  return best!
}
