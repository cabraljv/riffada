import { chordDifficulty, isOpenShape } from './chords'
import { chordName, parseChordName, transpose, type Quality } from './theory'

export type Mode = 'facil' | 'power' | 'original'
export type Arrangement = {
  map: Record<string, string>
  /** Casa do capotraste para soar no tom da gravação. */
  capo: number
  /** Semitons de diferença para a gravação (só sem capotraste). */
  shift: number
  shapes: string[]
}

const PLAIN: Record<Quality, Quality> = {
  maj: 'maj', m: 'm', '7': 'maj', m7: 'm', maj7: 'maj', '5': '5', sus4: 'maj', sus2: 'maj',
  add9: 'maj', '6': 'maj', dim7: 'm', m7b5: 'm', aug: 'maj',
}

function build(names: string[], semis: number, plain: boolean): Record<string, string> {
  return Object.fromEntries(
    names.map((n) => {
      const c = parseChordName(n)
      if (!c) return [n, n]
      const t = transpose(c, semis)
      if (!plain) return [n, chordName(t)]
      // Um acorde com sétima que já é aberto e fácil fica como está (E7, A7, Em7…).
      const own = chordName({ ...t, bass: null })
      const simple = chordName({ root: t.root, quality: PLAIN[t.quality], bass: null })
      return [n, isOpenShape(own) && chordDifficulty(own) <= chordDifficulty(simple) ? own : simple]
    }),
  )
}

/**
 * Acha a versão mais fácil da música: testa todos os tons, troca acordes complicados
 * por versões simples e dá preferência ao que a pessoa já sabe tocar.
 */
export function arrange(names: string[], mode: Mode, opts: { known: string[]; useCapo: boolean; sheetCapo?: number }): Arrangement {
  const base = opts.sheetCapo ?? 0
  const finish = (map: Record<string, string>, capo: number, shift: number): Arrangement => ({
    map, capo, shift, shapes: [...new Set(Object.values(map))],
  })
  if (mode === 'original') return finish(build(names, 0, false), base, 0)
  if (mode === 'power') {
    // Power chords são móveis: tocam no tom real, sem capotraste.
    const map = Object.fromEntries(names.map((n) => {
      const c = parseChordName(n)
      return [n, c ? chordName({ root: (c.root + base) % 12, quality: '5', bass: null }) : n]
    }))
    return finish(map, 0, 0)
  }
  let best: Arrangement | null = null
  let bestCost = Infinity
  for (let semis = -11; semis <= 11; semis++) {
    const capo = base - semis
    if (opts.useCapo ? capo < 0 || capo > 7 : semis < -6 || semis > 6) continue
    const map = build(names, semis, true)
    const shapes = [...new Set(Object.values(map))]
    const effort = shapes.reduce((sum, s) => sum + (opts.known.includes(s) ? 0.3 : chordDifficulty(s) + 0.5), 0)
    const cost = effort + (opts.useCapo ? capo * 0.12 : Math.abs(semis - base) * 0.12)
    if (cost < bestCost - 1e-9) {
      bestCost = cost
      best = finish(map, opts.useCapo ? capo : 0, opts.useCapo ? 0 : semis - base)
    }
  }
  return best ?? finish(build(names, 0, true), base, 0)
}
