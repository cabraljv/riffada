import { useEffect, useRef, useState, type CSSProperties, type Ref, useImperativeHandle } from 'react'
import { IN_TUNE, type Reading } from '../../audio/tuner-ear'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { noteName, TUNING } from '../../music/theory'
import { useStore } from '../../state/store'
import type { TunerScene, Match } from '../../three/tuner-scene'
import { useLatest, useReducedMotion } from '../hooks'

/** One color per string, from the 6th to the 1st, only in the tuner: there are no fingers here to confuse them with. */
const COLORS = ['#ff4257', '#ffd21f', '#35b6ff', '#ff9430', '#6be04c', '#c65bff']
const OPENING = 44
/** Turns cents into an angle. Near the center the fan opens wider: that is where the string gets in tune. */
const angle = (c: number) => -Math.sign(c) * OPENING * Math.min(1, Math.abs(c) / 50) ** 0.7
const polar = (r: number, g: number) => `${(r * Math.cos((g * Math.PI) / 180)).toFixed(1)} ${(r * Math.sin((g * Math.PI) / 180)).toFixed(1)}`
const sector = (r1: number, r2: number, a: number, b: number) => `M${polar(r1, a)}L${polar(r2, a)}A${r2} ${r2} 0 0 1 ${polar(r2, b)}L${polar(r1, b)}A${r1} ${r1} 0 0 0 ${polar(r1, a)}Z`
const RIGHT = angle(-IN_TUNE)
const TICKS = Array.from({ length: 21 }, (_, i) => (i - 10) * 5)

export type HeadstockHandle = { sound: (v: number) => void }

/** The headstock in 3D and, on top of it, the letters of the pegs and the fan that measures the current string. */
export function Headstock({ l, strings = TUNING, onString, ref }: { l: Reading; /** Note of each open string. */ strings?: number[]; onString: (i: number) => void; ref?: Ref<HeadstockHandle> }) {
  const box = useRef<HTMLDivElement>(null)
  const leftHanded = useStore((s) => s.leftHanded)
  const still = useReducedMotion()
  const [map, setMap] = useState<Match | null>(null)
  const [scene, setScene] = useState<TunerScene | null>(null)
  const mirror = leftHanded ? -1 : 1
  const { string, meter, phase } = l
  const active = phase !== 'ready'
  const hit = l.passed || (l.inTune && l.sounding)
  const now = useLatest({ leftHanded })

  useEffect(() => {
    const host = box.current!
    const canvas = document.createElement('canvas')
    let c: TunerScene | null = null
    let ro: ResizeObserver | null = null
    let gone = false
    void import('../../three/tuner-scene').then(({ TunerScene, layoutHead }) => {
      if (gone) return
      try {
        host.prepend(canvas)
        c = new TunerScene(canvas, still)
        setScene(c)
      } catch {
        // Without WebGL the letters, the strings and the fan remain, which is enough to tune.
        canvas.remove()
      }
      ro = new ResizeObserver(() => {
        const [w, h] = [host.clientWidth, host.clientHeight]
        if (!w || !h) return
        c?.resize(w, h, now.current.leftHanded)
        setMap(layoutHead(w, h, now.current.leftHanded))
      })
      ro.observe(host)
    })
    return () => {
      gone = true
      ro?.disconnect()
      c?.dispose()
      setScene(null)
      setMap(null)
    }
  }, [still, leftHanded, now])

  /** A 1st string tuned to E is written in lowercase, so it is not mistaken for the 6th. */
  const letter = (i: number) => (i === 5 && strings[5] === TUNING[5] ? 'e' : noteName(strings[i]))
  const key = l.done.join()
  useEffect(() => scene?.changes({ string, done: l.done, active, hit }), [scene, string, key, active, hit]) // eslint-disable-line react-hooks/exhaustive-deps
  useImperativeHandle(ref, () => ({ sound: (v) => scene?.hear(v) }), [scene])

  const cents = l.cents === null ? null : Math.round(l.cents)
  const arrow = cents === null || Math.abs(cents) <= IN_TUNE ? 0 : Math.sign(-cents)
  const turn = l.cents === null ? 0 : angle(l.cents)
  const fan = meter && active
  const bolt = map ? Math.max(13, map.u * 0.2) : 0
  const axis = map?.strings[string]
  /** The whole fan has a radius of about 385 in the drawing and is 1.75 nut widths long on the guitar. */
  const size = map ? (map.u * 1.75) / 385 : 1
  return (
    <div ref={box} className={`headstock ${l.sounding || l.passed ? 'sounding' : ''} ${hit ? 'right' : ''}`} style={{ '--color': COLORS[string] } as CSSProperties}>
      {map && axis && (
        <svg viewBox={`0 0 ${map.w} ${map.h}`}>
          {!scene && TUNING.map((_, i) => <path key={i} d={`M${map.strings[i].x} ${map.strings[i].y}h${mirror * map.w}`} stroke={COLORS[i]} strokeWidth={i === string ? 6 : 3} />)}
          {TUNING.map((_, i) => {
            const isTurn = i === string && active
            const done = l.done[i] || (isTurn && l.passed)
            const { x, y } = map.pegs[i]
            const label = t.tuner.peg[done ? 'tuned' : phase === 'check' ? 'unchecked' : 'tune']
            return (
              <g key={i} role="button" tabIndex={0} transform={`translate(${x} ${y}) scale(${bolt / 50})`} className={`peg ${isTurn ? 'turn' : ''} ${done ? 'done' : ''} ${i === l.ready ? 'played' : ''}`} style={{ '--color': COLORS[i] } as CSSProperties}
                aria-label={label(say.string(i), say.spokenNote(strings[i]))} aria-current={isTurn || undefined}
                onClick={() => onString(i)} onKeyDown={(e) => { if (e.key === 'Enter') onString(i) }}>
                {/* The 3D peg button, right above, can be clicked too. */}
                <rect x="-62" y="-190" width="124" height="250" fill="transparent" />
                <circle r="50" className="peg-plate" />
                <text className="peg-letter">{letter(i)}</text>
                {isTurn && <circle r="61" pathLength="1" strokeDasharray={`${l.held} 1`} transform="rotate(-90)" className="peg-ring" />}
                {done && <circle key="pulse" r="58" className="peg-pulse" />}
                {(done || phase === 'check') && <g className={`badge ${done ? '' : 'missing'}`} transform="translate(40 -40)"><circle r="25" /><path d="M-11 1l7 8L11 -8" /></g>}
              </g>
            )
          })}
          <g className={`fan ${fan ? '' : 'out'}`} style={{ transform: `translate(${axis.x}px, ${axis.y}px) rotate(${mirror * axis.turn}deg) scale(${size * mirror}, ${size})` }}>
            <path d={sector(162, 214, -OPENING, OPENING)} className="fan-back" />
            <path d={sector(220, 262, -OPENING, OPENING)} className="fan-back light" />
            <path d={sector(162, 262, -RIGHT, RIGHT)} className="fan-right" />
            {TICKS.map((c) => <path key={c} d={`M${polar(c % 25 ? 238 : 226, angle(c))}L${polar(258, angle(c))}`} className={c ? 'fan-tick' : 'fan-tick zero'} />)}
            <path d={sector(74, 156, -OPENING, -15)} className="fan-side" />
            <path d={sector(74, 156, 15, OPENING)} className="fan-side" />
            <path d={sector(74, 156, -15, 15)} className="fan-window" />
            <path d="M34 0l14-15 14 15-14 15z" className="fan-guide" />
            <g transform={`translate(118 2) scale(${mirror} 1)`}><text className="fan-number">{cents === null ? '–' : cents > 0 ? `+${Math.min(999, cents)}` : Math.max(-999, cents)}</text></g>
            <g className={`bubble ${cents === null ? 'out' : ''}`} style={{ transform: `rotate(${turn}deg)` }}>
              <path d="M166 0H292" className="bubble-line" />
              <g style={{ transform: `translate(338px, 0) rotate(${-turn}deg)` }}>
                {arrow !== 0 && <path d={arrow > 0 ? 'M0 -84L24 -54H-24Z' : 'M0 84L24 54H-24Z'} className="bubble-arrow" />}
                <circle r="44" />
                <g transform={`translate(0 2) scale(${mirror} 1)`}><text className="bubble-letter">{letter(string)}</text></g>
              </g>
            </g>
          </g>
        </svg>
      )}
    </div>
  )
}
