import { memo, useMemo, useState } from 'react'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { chordNotes } from '../music/chart'
import { layoutLine, type Sheet as Parsed, type SheetLine } from '../music/sheet'
import { fingerSteps, voicingFor } from '../music/chords'
import { engine } from '../audio/engine'
import { href } from '../router'
import { FINGER_COLORS } from '../three/fingers'
import { ChordDiagram } from './ChordDiagram'
import { Glyph } from './Glyph'
import { Sheet } from './Sheet'

/** A line of lyrics with the chords tied to the syllables. */
export const Line = memo(function Line({ line, from, map, now = -1, onChord }: { line: Extract<SheetLine, { kind: 'lyric' }>; from: number; map: Record<string, string>; now?: number; onChord?: (c: string) => void }) {
  const words = useMemo(() => layoutLine(line.text, line.chords, from), [line, from])
  const only = !line.text
  return (
    <p className={`lyric ${line.chords.length ? 'with-chords' : ''} ${only ? 'only-chords' : ''}`}>
      {words.map((w, i) => (
        <span key={i} className="word">
          {w.map((u, k) => {
            const c = u.chord && (map[u.chord] ?? u.chord)
            const cls = u.index === now ? 'now' : undefined
            return (
              <span key={k} className="unit">
                {line.chords.length > 0 && (c ? onChord ? <button className={cls} data-chord={u.index} onClick={() => onChord(c)}>{say.chord(c)}</button> : <b className={cls}>{say.chord(c)}</b> : <b aria-hidden>{'​'}</b>)}
                {!only && <span>{u.text}</span>}
              </span>
            )
          })}
        </span>
      ))}
    </p>
  )
})

/** Index of the first chord of each line, counting through the whole song. */
export function lineStarts(lines: SheetLine[]): number[] {
  let n = 0
  return lines.map((l) => {
    const at = n
    if (l.kind === 'lyric') n += l.chords.length
    return at
  })
}

export function ChordPeek({ chord, onClose }: { chord: string; onClose: () => void }) {
  const v = voicingFor(chord)
  return (
    <Sheet onClose={onClose} label={t.chords.peek.label(say.chord(chord))}>
      <div className="chord-peek">
        <h2>{say.chord(chord)}</h2>
        <p className="muted">{say.spokenChord(chord)}</p>
        {v ? (
          <>
            <ChordDiagram name={chord} width={170} />
            <ul className="fingers static">{fingerSteps(v).map((s) => <li key={s.finger} className="on"><span><i style={{ background: FINGER_COLORS[s.finger] }}>{s.finger}</i>{say.finger(s)}</span></li>)}</ul>
            <div className="row">
              <button className="btn" onClick={() => engine.strum(chordNotes(chord))}><Glyph name="sound" /> {t.common.listen}</button>
              <a className="btn btn-line" href={href('chords', chord)}>{t.chords.peek.on3d}</a>
            </div>
          </>
        ) : <p>{t.chords.peek.noShape}</p>}
      </div>
    </Sheet>
  )
}

/** The whole sheet to read: lyrics, chords that can be tapped, and the tabs where they belong. */
export function SheetMusic({ sheet, map, scale, chords, onTab }: { sheet: Parsed; map: Record<string, string>; scale: number; chords: boolean; onTab: (i: number) => void }) {
  const [peek, setPeek] = useState<string | null>(null)
  const starts = useMemo(() => lineStarts(sheet.lines), [sheet])
  const first = useMemo(() => sheet.lines.map((l, i) => l.kind === 'tab' && sheet.lines.findIndex((x) => x.kind === 'tab' && x.tab === l.tab) === i), [sheet])
  return (
    <article className="chord-sheet" style={{ fontSize: `${scale}em` }}>
      {sheet.lines.map((l, i) =>
        l.kind === 'section' ? <h2 key={i}>{l.text}</h2>
        : l.kind === 'tab' ? (
          <div key={i} className="chord-sheet-tab">
            {first[i] && <button className="btn btn-line" onClick={() => onTab(l.tab)}><Glyph name="play" size={18} /> {t.songs.reader.playTab}</button>}
            <pre tabIndex={0}>{(l.pm ? [l.pm, ...l.rows] : l.rows).join('\n')}</pre>
          </div>
        ) : !chords && !l.text ? null : (
          <Line key={i} line={chords ? l : { ...l, chords: [] }} from={starts[i]} map={map} onChord={setPeek} />
        ),
      )}
      {peek && <ChordPeek chord={peek} onClose={() => setPeek(null)} />}
    </article>
  )
}
