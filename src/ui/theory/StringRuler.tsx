import { useRef, useState } from 'react'
import { t } from '../../i18n'
import { mod12, SHARPS } from '../../music/scales'
import { useSnippet, type DemoProps } from './parts'
import { playNote } from './playback'

const [G, E] = [55, 40]
const FRETS = 13
/** Drag and count: each fret is a half step. The riffs of the card show the low E string. */
export function StringRuler({ id, snippets }: DemoProps<unknown>) {
  const x = t.theoryUi.frets
  const { openStrings, openString, intervals } = t.music
  const [[from, to], set] = useState<[number, number]>([5, 7])
  const { playing } = useSnippet(id, snippets)
  const last = useRef(7)
  const press = (f: number, again = false) => {
    if (f === last.current && !again) return
    set(([, b]) => [b, f])
    last.current = f
    playNote(G + f, { dur: 1.1 })
  }
  const n = Math.abs(to - from)
  const base = playing ? E : G
  const sounding = playing?.notes[0] !== undefined ? playing.notes[0] - E : null
  return (
    <div className="ruler">
      <div className="ruler-neck" role="group" aria-label={x.neck(openStrings[playing ? 0 : 3])}>
        <i key={`${from}-${to}-${playing?.i}`} className="ruler-string" />
        {!playing && n > 0 && <span className="ruler-gap" style={{ left: `${((Math.min(from, to) + 0.5) / FRETS) * 100}%`, width: `${(n / FRETS) * 100}%` }} />}
        {Array.from({ length: FRETS }, (_, f) => (
          <button key={f} type="button" className={`${playing ? '' : f === to ? 'here' : f === from ? 'before' : ''} ${sounding === f ? 'on' : ''} ${f ? '' : 'open'}`} aria-label={x.note(f, SHARPS[mod12(base + f)])}
            onPointerDown={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); press(f, true) }}
            onPointerEnter={(e) => { if (e.buttons === 1) press(f) }}
            onClick={(e) => { if (e.detail === 0) press(f, true) }}>
            <b>{SHARPS[mod12(base + f)]}</b><small>{f || openString}</small>
          </button>
        ))}
      </div>
      <p className="reading" aria-live="polite">
        {playing
          ? <><strong>{x.lowE}</strong><span>{sounding ? x.aboveOpen(sounding) : x.open}</span></>
          : <><strong>{x.distance(n)}</strong><span>{x.fromTo(SHARPS[mod12(G + from)], SHARPS[mod12(G + to)], n, intervals[n])}</span></>}
      </p>
      <p className="muted">{x.hint}</p>
    </div>
  )
}
