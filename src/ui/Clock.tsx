import { engine } from '../audio/engine'
import { FLATS, SHARPS, spoken } from '../music/escalas'
import type { Mark } from './Piano'

const at = (p: number, r: number) => [Math.sin((p / 12) * Math.PI * 2) * r, -Math.cos((p / 12) * Math.PI * 2) * r] as const
type Props = {
  marks?: Partial<Record<number, Mark>>
  /** Notas ligadas por linhas, na ordem dada. */
  path?: number[]
  closed?: boolean
  onPick?: (p: number) => void
  disabled?: boolean
  label: string
}

/** As doze notas em círculo, com o número de cada uma. Uma escala vira um polígono. */
export function Clock({ marks = {}, path = [], closed = true, onPick, disabled, label }: Props) {
  const pts = path.map((p) => at(p, 100).join(' '))
  return (
    <div className="clock" role="group" aria-label={label}>
      <svg viewBox="-160 -160 320 320" aria-hidden>
        <circle r="100" className="clock-ring" />
        {path.length > 1 && <path d={`M${pts.join('L')}${closed ? 'Z' : ''}`} className={closed ? 'clock-shape' : 'clock-line'} />}
        {Array.from({ length: 12 }, (_, p) => { const [x, y] = at(p, 70); return <text key={p} x={x} y={y + 5}>{p}</text> })}
      </svg>
      {Array.from({ length: 12 }, (_, p) => {
        const [x, y] = at(p, 126)
        return (
          <button key={p} type="button" disabled={disabled} className={marks[p] ?? ''} aria-pressed={marks[p] === 'sel'} aria-label={`${spoken(SHARPS[p])}, número ${p}`}
            style={{ left: `${50 + x / 3.2}%`, top: `${50 + y / 3.2}%` }} onClick={() => { engine.key(60 + p); onPick?.(p) }}>
            {SHARPS[p]}{SHARPS[p] !== FLATS[p] && <small>{FLATS[p]}</small>}
          </button>
        )
      })}
    </div>
  )
}
