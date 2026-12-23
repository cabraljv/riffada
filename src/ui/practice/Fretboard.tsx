import { useRef, useState, type KeyboardEvent } from 'react'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { useStore } from '../../state/store'
import { useMedia } from '../hooks'

export const FRETS = 13
const INLAYS: Record<number, number> = { 3: 1, 5: 1, 7: 1, 9: 1, 12: 2 }
export type Signal = 'right' | 'wrong' | 'shown'

/** A neck to point at: upright on the phone, lying down on a wide screen. A single tab stop, and the arrow keys to move. */
export function Fretboard({ signals, string, onPick }: { signals: Record<string, Signal>; string: number; onPick?: (string: number, fret: number) => void }) {
  const left = useStore((s) => s.leftHanded)
  const wide = useMedia('(min-width: 900px)')
  const [at, setAt] = useState<[number, number]>([string, 0])
  const box = useRef<HTMLDivElement>(null)
  // On the phone the 6th string is on the left, as in a chord diagram; lying down it is at the bottom, as in a tab.
  const place = (s: number, f: number) => {
    const across = (wide ? 5 - s : left ? 5 - s : s) + 1
    const along = (wide && left ? FRETS - 1 - f : f) + 2
    return wide ? { gridRow: across, gridColumn: along } : { gridColumn: across + 1, gridRow: along - 1 }
  }
  const keys = (e: KeyboardEvent) => {
    const [s, f] = at
    const m: Record<string, [number, number]> = wide
      ? { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowRight: [0, left ? -1 : 1], ArrowLeft: [0, left ? 1 : -1] }
      : { ArrowRight: [left ? -1 : 1, 0], ArrowLeft: [left ? 1 : -1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }
    const d = m[e.key]
    if (!d) return
    e.preventDefault()
    const to: [number, number] = [Math.min(5, Math.max(0, s + d[0])), Math.min(FRETS - 1, Math.max(0, f + d[1]))]
    setAt(to)
    box.current?.querySelector<HTMLElement>(`[data-k="${to[0]}:${to[1]}"]`)?.focus()
  }
  return (
    <div ref={box} className={`neck ${wide ? 'lying' : 'upright'} ${onPick ? '' : 'look-only'}`} role="group" aria-label={t.practice.notes.neck} onKeyDown={keys}>
      {Array.from({ length: FRETS }, (_, f) => (
        <span key={`n${f}`} className={`neck-fret ${INLAYS[f] ? 'inlay' : ''}`} style={wide ? { gridRow: 7, gridColumn: place(0, f).gridColumn } : { gridColumn: 1, gridRow: place(0, f).gridRow }} aria-hidden>{f}</span>
      ))}
      {Array.from({ length: 6 }, (_, s) => Array.from({ length: FRETS }, (_, f) => {
        const k = `${s}:${f}`
        return (
          <button key={k} data-k={k} style={place(s, f)} disabled={!onPick} tabIndex={at[0] === s && at[1] === f ? 0 : -1}
            className={`${f === 0 ? 'open' : ''} ${s === string ? 'wanted' : ''} ${signals[k] ?? ''}`} aria-label={`${t.music.openStrings[s]}, ${say.string(s)}, ${f ? t.music.fret(f) : t.music.openString}`}
            onFocus={() => setAt([s, f])} onPointerDown={(e) => { if (e.button === 0) onPick?.(s, f) }} onClick={(e) => { if (e.detail === 0) onPick?.(s, f) }}>
            <i style={{ ['--gauge' as string]: `${3.4 - s * 0.42}px` }} />
          </button>
        )
      }))}
    </div>
  )
}
