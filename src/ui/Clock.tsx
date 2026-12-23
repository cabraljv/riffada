import { useRef } from 'react'
import { engine } from '../audio/engine'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { FLATS, mod12, SHARPS } from '../music/scales'
import type { Mark } from './Piano'

const at = (p: number, r: number) => [Math.sin((p / 12) * Math.PI * 2) * r, -Math.cos((p / 12) * Math.PI * 2) * r] as const
const polyline = (ps: number[]) => ps.map((p) => at(p, 100).map((x) => x.toFixed(2)).join(' ')).join('L')
type Props = {
  marks?: Partial<Record<number, Mark>>
  /** Notes joined by lines, in the given order. */
  path?: number[]
  closed?: boolean
  /** How many semitones the drawing has turned since it was born. It can go past 12: it spins, it does not jump. */
  turn?: number
  /** Notes sounding now. A single one moves the hand; several draw the chord. */
  lit?: number[]
  /** Traces the path little by little when it changes. */
  draw?: boolean
  /** Order of the notes around the circle. Without it, one semitone at a time. */
  order?: (p: number) => number
  /** What to write on each spot, instead of the name. */
  names?: (p: number) => string
  onPick?: (p: number) => void
  onSound?: (midi: number) => void
  disabled?: boolean
  label: string
}

/** The twelve notes in a circle, each with its number. A scale becomes a polygon. */
export function Clock({ marks = {}, path = [], closed = true, turn = 0, lit = [], draw, order = (p) => p, names, onPick, onSound, disabled, label }: Props) {
  // The polygon is drawn in its original position and turned afterwards, so the turn is a real turn.
  const d = path.length > 1 ? `M${polyline(path.map((p) => order(mod12(p - turn))))}${closed ? 'Z' : ''}` : ''
  const sounding = [...new Set(lit.map((m) => mod12(Math.round(m))))]
  const angle = useRef(0)
  if (sounding.length === 1) {
    // The shortest way, without going back around the whole clock when passing from 11 to 0.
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
          <button key={p} type="button" disabled={disabled} className={`${marks[p] ?? ''} ${sounding.includes(p) ? 'sounding' : ''}`} aria-pressed={marks[p] === 'sel'} aria-label={t.theoryUi.clock.note(say.spokenLetter(SHARPS[p]), p)}
            style={{ left: `${50 + x / 3.2}%`, top: `${50 + y / 3.2}%` }} onClick={() => { onSound ? onSound(60 + p) : engine.key(60 + p); onPick?.(p) }}>
            {names ? names(p) : <>{SHARPS[p]}{SHARPS[p] !== FLATS[p] && <small>{FLATS[p]}</small>}</>}
          </button>
        )
      })}
    </div>
  )
}
