import { engine } from '../audio/engine'
import { mod12, SHARPS, spoken } from '../music/scales'
import { useMedia } from './hooks'

const BLACK = [1, 3, 6, 8, 10]
export type Mark = 'given' | 'right' | 'wrong' | 'sel'
type Props = {
  /** Marca por nota (0 a 11). */
  marks?: Partial<Record<number, Mark>>
  labels?: Partial<Record<number, string>>
  /** Notas soando agora (midi). Fora do teclado, acendem na oitava mais próxima. */
  lit?: number[]
  onKey?: (pitch: number, midi: number) => void
  /** Som da tecla. Sem isso, piano elétrico. */
  onSound?: (midi: number) => void
  disabled?: boolean
  label: string
}

/** Teclado de duas oitavas (uma no celular). Toda tecla soa. */
export function Piano({ marks = {}, labels = {}, lit = [], onKey, onSound, disabled, label }: Props) {
  const wide = useMedia('(min-width: 700px)')
  const count = wide ? 24 : 12
  const base = 60
  const whites = Array.from({ length: count + 1 }, (_, i) => i).filter((i) => !BLACK.includes(mod12(i)))
  const w = 100 / whites.length
  const sounding = new Set(lit.map((m) => {
    const i = Math.round(m) - base
    return i < 0 ? mod12(i) : i > count ? mod12(i) + count - 12 : i
  }))
  const key = (i: number, black: boolean) => {
    const p = mod12(i)
    const left = black ? whites.filter((x) => x < i).length * w - w * 0.31 : whites.indexOf(i) * w
    return (
      <button key={i} type="button" disabled={disabled} className={`${black ? 'black' : 'white'} ${marks[p] ?? ''} ${sounding.has(i) ? 'sounding' : ''}`} style={{ left: `${left}%`, width: `${black ? w * 0.62 : w}%` }}
        aria-label={spoken(SHARPS[p])} onClick={() => { onSound ? onSound(base + i) : engine.key(base + i); onKey?.(p, base + i) }}>
        <span>{labels[p] ?? (black ? '' : SHARPS[p])}</span>
      </button>
    )
  }
  return (
    <div className="piano" role="group" aria-label={label}>
      {whites.map((i) => key(i, false))}
      {Array.from({ length: count }, (_, i) => i).filter((i) => BLACK.includes(mod12(i))).map((i) => key(i, true))}
    </div>
  )
}
