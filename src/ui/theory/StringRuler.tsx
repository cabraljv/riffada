import { useRef, useState } from 'react'
import { INTERVALS, mod12, SHARPS } from '../../music/scales'
import { useSnippet, type DemoProps } from './parts'
import { playNote } from './playback'

const [G, E] = [55, 40]
const FRETS = 13
/** Arraste e conte: cada casa é um semitom. Os riffs do cartão mostram a corda Mi grave. */
export function StringRuler({ id, snippets }: DemoProps<unknown>) {
  const [[from, to], set] = useState<[number, number]>([5, 7])
  const { playing } = useSnippet(id, snippets)
  const last = useRef(7)
  const stomp = (f: number, emptySkill = false) => {
    if (f === last.current && !emptySkill) return
    set(([, b]) => [b, f])
    last.current = f
    playNote(G + f, { dur: 1.1 })
  }
  const n = Math.abs(to - from)
  const base = playing ? E : G
  const sounding = playing?.notes[0] !== undefined ? playing.notes[0] - E : null
  return (
    <div className="ruler">
      <div className="ruler-neck" role="group" aria-label={`Corda ${playing ? 'Mi grave' : 'Sol'}, da solta à casa 12`}>
        <i key={`${from}-${to}-${playing?.i}`} className="ruler-string" />
        {!playing && n > 0 && <span className="ruler-gap" style={{ left: `${((Math.min(from, to) + 0.5) / FRETS) * 100}%`, width: `${(n / FRETS) * 100}%` }} />}
        {Array.from({ length: FRETS }, (_, f) => (
          <button key={f} type="button" className={`${playing ? '' : f === to ? 'here' : f === from ? 'before' : ''} ${sounding === f ? 'on' : ''} ${f ? '' : 'open'}`} aria-label={`${f ? `Casa ${f}` : 'Corda solta'}, ${SHARPS[mod12(base + f)]}`}
            onPointerDown={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); stomp(f, true) }}
            onPointerEnter={(e) => { if (e.buttons === 1) stomp(f) }}
            onClick={(e) => { if (e.detail === 0) stomp(f, true) }}>
            <b>{SHARPS[mod12(base + f)]}</b><small>{f || 'release'}</small>
          </button>
        ))}
      </div>
      <p className="reading" aria-live="polite">
        {playing
          ? <><strong>Corda Mi grave</strong><span>{sounding ? `Casa ${sounding}: ${sounding === 1 ? 'um semitom' : 'um tom'} acima da solta.` : 'Solta.'}</span></>
          : <><strong>{n === 0 ? 'A mesma casa' : `${n} ${n === 1 ? 'casa' : 'casas'} = ${n} ${n === 1 ? 'semitom' : 'semitons'}`}</strong><span>De {SHARPS[mod12(G + from)]} a {SHARPS[mod12(G + to)]}{n === 2 ? ': um tom.' : n === 1 ? ': a menor distância.' : n ? `: ${INTERVALS[n]}.` : '.'}</span></>}
      </p>
      <p className="muted">Clique em duas casas, ou arraste o dedo pela corda.</p>
    </div>
  )
}
