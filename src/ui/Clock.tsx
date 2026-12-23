import { useRef } from 'react'
import { engine } from '../audio/engine'
import { FLATS, mod12, SHARPS, spoken } from '../music/scales'
import type { Mark } from './Piano'

const at = (p: number, r: number) => [Math.sin((p / 12) * Math.PI * 2) * r, -Math.cos((p / 12) * Math.PI * 2) * r] as const
const polyline = (ps: number[]) => ps.map((p) => at(p, 100).map((x) => x.toFixed(2)).join(' ')).join('L')
type Props = {
  marks?: Partial<Record<number, Mark>>
  /** Notas ligadas por linhas, na ordem dada. */
  path?: number[]
  closed?: boolean
  /** Quantos semitons o desenho já girou desde que nasceu. Pode passar de 12: ele roda, não pula. */
  turn?: number
  /** Notas soando agora. Uma só leva o ponteiro; várias desenham o acorde. */
  lit?: number[]
  /** Risca o caminho aos poucos quando ele muda. */
  draw?: boolean
  /** Ordem das casas em volta do círculo. Sem isso, de semitom em semitom. */
  order?: (p: number) => number
  /** O que escrever em cada casa, no lugar do nome. */
  names?: (p: number) => string
  onPick?: (p: number) => void
  onSound?: (midi: number) => void
  disabled?: boolean
  label: string
}

/** As doze notas em círculo, com o número de cada uma. Uma escala vira um polígono. */
export function Clock({ marks = {}, path = [], closed = true, turn = 0, lit = [], draw, order = (p) => p, names, onPick, onSound, disabled, label }: Props) {
  // O polígono é desenhado na posição de origem e girado depois, para o giro ser um giro de verdade.
  const d = path.length > 1 ? `M${polyline(path.map((p) => order(mod12(p - turn))))}${closed ? 'Z' : ''}` : ''
  const sounding = [...new Set(lit.map((m) => mod12(Math.round(m))))]
  const angle = useRef(0)
  if (sounding.length === 1) {
    // Pelo caminho mais curto, sem voltar o relógio inteiro ao passar do 11 para o 0.
    const target = order(sounding[0]) * 30
    angle.current += ((((target - angle.current + 180) % 360) + 360) % 360) - 180
  }
  const chord = sounding.length > 1 ? [...sounding].sort((a, b) => order(a) - order(b)) : []
  return (
    <div className="clock" role="group" aria-label={label}>
      <svg viewBox="-160 -160 320 320" aria-hidden>
        <circle r="100" className="clock-ring" />
        {d && (
          <g className="clock-turn" style={{ transform: `rotate(${turn * 30}deg)` }}>
            <path key={draw ? d : ''} d={d} pathLength={1} className={`${closed ? 'clock-shape' : 'clock-line'} ${draw ? 'draws' : ''}`} />
          </g>
        )}
        {chord.length > 0 && <path key={chord.join()} d={`M${polyline(chord.map(order))}Z`} className="clock-chord" />}
        <g className={`clock-hand ${sounding.length === 1 ? 'on' : ''}`} style={{ transform: `rotate(${angle.current}deg)` }}><path d="M0 14V-84" /><path d="M-8 -78L0 -97L8 -78Z" /></g>
        {sounding.map((p) => { const [x, y] = at(order(p), 100); return <circle key={p} cx={x} cy={y} r="8" className="clock-sounding" /> })}
        {Array.from({ length: 12 }, (_, p) => { const [x, y] = at(order(p), 72); return <text key={p} x={x} y={y + 5} className={sounding.includes(p) ? 'on' : ''}>{p}</text> })}
      </svg>
      {Array.from({ length: 12 }, (_, p) => {
        const [x, y] = at(order(p), 126)
        return (
          <button key={p} type="button" disabled={disabled} className={`${marks[p] ?? ''} ${sounding.includes(p) ? 'sounding' : ''}`} aria-pressed={marks[p] === 'sel'} aria-label={`${spoken(SHARPS[p])}, número ${p}`}
            style={{ left: `${50 + x / 3.2}%`, top: `${50 + y / 3.2}%` }} onClick={() => { onSound ? onSound(60 + p) : engine.key(60 + p); onPick?.(p) }}>
            {names ? names(p) : <>{SHARPS[p]}{SHARPS[p] !== FLATS[p] && <small>{FLATS[p]}</small>}</>}
          </button>
        )
      })}
    </div>
  )
}
