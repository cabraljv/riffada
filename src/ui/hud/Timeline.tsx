import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { secondsAt } from '../../music/clock'
import type { HudState } from './types'

const clockText = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
/** Above this the chord names run into each other; the bubble still says which one it is. */
const NAMES_FIT = 24

/**
 * Timeline of the song: one block per bar. Clicking, dragging or using the arrow keys goes to the start of the bar,
 * which is where one can come in playing. `from` is the number of the first bar, when only a piece is being practiced.
 */
export function Timeline({ s, from = 0 }: { s: HudState; from?: number }) {
  const { chart, frame, answers, seek, c } = s
  const rail = useRef<HTMLDivElement>(null)
  const needle = useRef<HTMLElement>(null)
  const total = Math.max(1, Math.ceil(chart.beats / chart.meter))
  const [here, setHere] = useState(0)
  /** Bar under the pointer. `held` is a drag in progress: the song only jumps on release. */
  const [aim, setAim] = useState<{ n: number; held: boolean } | null>(null)
  const secondsTo = (beats: number) => (secondsAt(chart, beats) - secondsAt(chart, 0)) / c.speed

  const chords = useMemo(() => Array.from({ length: total }, (_, n) => {
    const inBar = chart.events.filter((e) => e.chord && Math.floor(e.beat / chart.meter) === n).map((e) => say.chord(e.chord!))
    return [...new Set(inBar)].join(' ')
  }), [chart, total])
  /** With a recording there are bars the chord sheet does not reach, where only the band plays. */
  const filled = useMemo(() => new Set(chart.events.map((e) => Math.floor(e.beat / chart.meter))), [chart])
  const notes = useMemo(() => {
    const out = Array.from({ length: total }, () => ({ right: 0, wrong: 0 }))
    answers.forEach((o, i) => {
      const b = o && out[Math.floor(chart.events[i]?.beat / chart.meter)]
      if (b) b[o.v === 'miss' ? 'wrong' : 'right']++
    })
    return out
  }, [answers, chart, total])

  useEffect(() => frame.on((beat, startBeat) => {
    const b = Math.min(chart.beats, Math.max(0, beat, startBeat))
    needle.current?.style.setProperty('left', `${(b / (total * chart.meter)) * 100}%`)
    setHere(Math.min(total - 1, Math.floor(b / chart.meter + 1e-6)))
  }), [frame, chart, total])

  const barAt = (e: PointerEvent) => {
    const r = rail.current!.getBoundingClientRect()
    return Math.min(total - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * total)))
  }
  const jumpTo = (n: number) => seek(Math.min(total - 1, Math.max(0, n)) * chart.meter)
  const words = t.player.timeline
  return (
    <div className="timeline">
      <span className="timeline-time">{clockText(secondsTo(here * chart.meter))}</span>
      <div
        ref={rail} className={`timeline-rail ${total > NAMES_FIT ? 'many' : ''}`} role="slider" tabIndex={0} aria-label={words.label}
        aria-valuemin={1} aria-valuemax={total} aria-valuenow={here + 1} aria-valuetext={words.barOf(from + here + 1, chords[here], from + total)}
        onPointerDown={(e) => {
          if (e.button) return
          e.currentTarget.setPointerCapture?.(e.pointerId)
          setAim({ n: barAt(e), held: true })
        }}
        onPointerMove={(e) => setAim((m) => ({ n: barAt(e), held: !!m?.held }))}
        onPointerUp={(e) => {
          if (!aim?.held) return
          jumpTo(barAt(e))
          setAim(e.pointerType === 'mouse' ? { n: barAt(e), held: false } : null)
        }}
        onPointerCancel={() => setAim(null)}
        onPointerLeave={() => setAim((m) => (m?.held ? m : null))}
        onKeyDown={(e) => {
          const n = { ArrowLeft: here - 1, ArrowDown: here - 1, ArrowRight: here + 1, ArrowUp: here + 1, PageDown: here - 4, PageUp: here + 4, Home: 0, End: total - 1 }[e.key]
          if (n === undefined) return
          e.preventDefault()
          jumpTo(n)
        }}
      >
        {notes.map((b, n) => (
          <i key={n} className={`${chart.beatTimes && !filled.has(n) ? 'empty-mark' : ''} ${n === here ? 'here' : ''} ${b.wrong ? 'missed' : b.right ? 'right' : ''} ${aim?.n === n ? 'aim' : ''}`}>
            {total <= NAMES_FIT && chords[n] !== chords[n - 1] && chords[n]}
          </i>
        ))}
        <b ref={needle} className="timeline-needle" />
        {aim && <span className="timeline-bubble" style={{ left: `${((aim.n + 0.5) / total) * 100}%` }}>{words.bar(from + aim.n + 1, chords[aim.n])}</span>}
      </div>
      <span className="timeline-time">{clockText(secondsTo(chart.beats))}</span>
    </div>
  )
}
