import { useRef, useState } from 'react'
import { tapTempo } from '../../audio/metronome'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import type { Sheet } from '../../music/sheet'
import { useStore } from '../../state/store'
import type { ImportedSong } from '../../types/save'
import { Glyph } from '../../ui/Glyph'
import { useWakeLock } from '../../ui/hooks'
import { SheetMusic } from '../../ui/SheetMusic'
import { Stepper } from '../../ui/Stepper'
import { useAutoScroll } from '../../ui/useAutoScroll'
import { useMetronome } from '../../ui/useMetronome'

const PACES = [0.5, 0.75, 1, 1.25, 1.5, 2]

/** Reading as on Cifra Club: lyrics with chords, scrolling, metronome and lyrics size. */
export function Reader({ song, sheet, map, count, onTab }: { song: ImportedSong; sheet: Sheet; map: Record<string, string>; count: number; onTab: (i: number) => void }) {
  const edit = useStore((s) => s.editSong)
  const body = useRef<HTMLDivElement>(null)
  const [roll, setRoll] = useState(false)
  const [pace, setPace] = useState(1)
  const [chords, setChords] = useState(true)
  const [measure] = useState(tapTempo)
  const metro = useMetronome(song.bpm, 4)
  const scale = song.textScale ?? 1
  // How long it takes to read it all: the chords and also the tabs, which in a heavy song are almost the whole sheet.
  const beats = count * song.beats + sheet.tabs.reduce((s, x) => s + x.beats, 0)
  const lines = sheet.lines.filter((l) => l.kind === 'lyric').length
  useAutoScroll(roll, (beats ? (beats * 60) / song.bpm : lines * 4) / pace, body, () => setRoll(false))
  useWakeLock(roll || metro.on)
  const setBpm = (bpm: number) => edit(song.id, { bpm: Math.min(220, Math.max(40, bpm)) })
  const p = t.songs.reader
  return (
    <>
      <div className="read-size">
        <Stepper label={p.size} value={`${Math.round(scale * 100)}%`} small={p.sizeUnit} min={scale <= 0.8} max={scale >= 1.8} onStep={(d) => edit(song.id, { textScale: Math.round((scale + d * 0.1) * 10) / 10 })} />
        <button className="pill" aria-pressed={chords} onClick={() => setChords(!chords)}>{p.chords}</button>
      </div>
      <div ref={body}><SheetMusic sheet={sheet} map={map} scale={scale} chords={chords} onTab={onTab} /></div>
      <div className="read-bar" role="toolbar" aria-label={p.toolbar}>
        <div>
          <button className="pill" aria-pressed={roll} onClick={() => setRoll(!roll)}><Glyph name={roll ? 'stop' : 'scroll'} size={20} /> {p.scroll}</button>
          <Stepper label={p.scrollSpeed} value={`${say.number(pace, 2)}x`} small={p.scrollUnit} min={pace === PACES[0]} max={pace === PACES[PACES.length - 1]} onStep={(d) => setPace(PACES[PACES.indexOf(pace) + d])} />
        </div>
        <div>
          <button className="pill" aria-pressed={metro.on} onClick={metro.toggle}>
            <span className="tiny-leds" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} className={metro.beat === i ? 'on' : ''} />)}</span> {p.metronome}
          </button>
          <Stepper label={p.tempo} value={String(song.bpm)} small="bpm" min={song.bpm <= 40} max={song.bpm >= 220} onStep={(d) => setBpm(song.bpm + d * 2)} />
          <button className="pill" title={p.tapHow} onClick={() => { const v = measure(); if (v) setBpm(v) }}>{p.tap}</button>
        </div>
      </div>
    </>
  )
}
