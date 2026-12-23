import { memo, type Ref } from 'react'
import { STRING_NAMES } from '../music/theory'
import type { Chart } from '../music/chart'
import { FINGER_COLORS } from '../three/guitar-scene'

const TECH = { pm: 'PM', h: 'h', p: 'p', b: 'bend', v: '~~~', s: 'sl', t: 'T' }

/** Altura de cada linha da tablatura, contando de cima. */
const row = (i: number) => `${17 + i * 14.2}%`

/** Esteira que anda até a linha de toque. Quem move é o player, direto no DOM. */
export const Track = memo(function Track({ chart, px, names, ref }: { chart: Chart; px: number; names?: Record<string, string>; ref: Ref<HTMLDivElement> }) {
  const bars = Array.from({ length: chart.beats / chart.meter + 1 }, (_, i) => i)
  const blocks: { beat: number; dur: number; name: string }[] = []
  for (const e of chart.events) {
    const last = blocks[blocks.length - 1]
    const newBar = e.beat % chart.meter === 0
    if (!e.chord) continue
    if (last && last.name === e.chord && !newBar) last.dur = e.beat + e.dur - last.beat
    else blocks.push({ beat: e.beat, dur: e.dur, name: e.chord })
  }
  return (
    <div className={`track track-${chart.kind}`}>
      {chart.kind === 'riff' && (
        <div className="track-names" aria-hidden>
          {[...STRING_NAMES].reverse().map((n, i) => <span key={i} style={{ top: row(i) }}>{n}</span>)}
        </div>
      )}
      <div className="track-window">
        <div className="track-belt" ref={ref} style={{ width: chart.beats * px }}>
          {chart.kind === 'riff' && [0, 1, 2, 3, 4, 5].map((i) => <i key={i} className="track-line" style={{ top: row(i) }} />)}
          {bars.map((b) => <i key={b} className="track-bar" style={{ left: b * chart.meter * px }} />)}
          {blocks.map((b, i) => (
            <span key={i} className="track-chord" style={{ left: b.beat * px + 3, width: b.dur * px - 6 }}>{names?.[b.name] ?? b.name}</span>
          ))}
          {chart.events.map((e, i) =>
            chart.kind === 'acordes' ? (
              <span key={i} data-ev={i} className={`track-stroke ${e.stroke === 'u' ? 'up' : ''}`} style={{ left: e.beat * px }}>
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M12 4v15M6 13.5l6 6 6-6" /></svg>
              </span>
            ) : (
              <span key={i} data-ev={i} className="track-hit" style={{ left: e.beat * px }}>
                {e.notes.map((n) => (
                  <b key={n.string} style={{ top: row(5 - n.string), background: FINGER_COLORS[n.finger], width: Math.max(26, Math.min(e.dur * px - 4, 26 + e.dur * 10)) }}>{n.fret}</b>
                ))}
                {e.tech && <em>{TECH[e.tech]}</em>}
              </span>
            ),
          )}
        </div>
        <i className="track-head" />
      </div>
    </div>
  )
})
