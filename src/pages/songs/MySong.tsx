import { useMemo, useState } from 'react'
import { useAccount } from '../../account/account'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { log } from '../../log/log'
import { semitones, leftover } from '../../music/tuning'
import { chordChart, withTuning, type Chart, type StrumId } from '../../music/chart'
import { parseSheet } from '../../music/sheet'
import { guessKey, stringNumber, transpose } from '../../music/theory'
import type { Reward } from '../../rules/earnings'
import { go, href } from '../../router'
import { useStore } from '../../state/store'
import type { ImportedSong } from '../../types/save'
import { Confirm } from '../../ui/Confirm'
import { Glyph } from '../../ui/Glyph'
import { usePracticeClock } from '../../ui/hooks'
import { Player } from '../../ui/Player'
import { Line, lineStarts } from '../../ui/SheetMusic'
import { Reader } from './Reader'
import { ChordStrip, Done, useArrangement } from './parts'
import { useSetup } from './useSetup'

export function MySong({ id }: { id: string }) {
  const song = useStore((s) => s.songs.find((m) => m.id === id))
  if (!song) return <div className="page"><h1>{t.songs.mine.missing}</h1><a className="btn" href={href('songs')}>{t.songs.all}</a></div>
  return <Mine song={song} />
}

function Mine({ song }: { song: ImportedSong }) {
  usePracticeClock()
  const { id } = song
  const account = useAccount((s) => s.name)
  const remove = useStore((s) => s.removeSong)
  const edit = useStore((s) => s.editSong)
  const check = useStore((s) => s.checkSetlist)
  const finish = useStore((s) => s.finishSong)
  const sheet = useMemo(() => parseSheet(song.text), [song.text])
  const flow = useMemo(() => sheet.lines.flatMap((l) => (l.kind === 'lyric' ? l.chords.map((c) => c.name) : [])), [sheet])
  // The key on Cifra Club is the one that sounds, already with the capo.
  const sound = useMemo(() => {
    const shape = guessKey(flow)
    return sheet.key ?? (shape && transpose(shape, sheet.capo + semitones(sheet.tuning)))
  }, [sheet, flow])
  const { arr, version, panel, known, capo } = useArrangement(sheet.chords, sound, sheet.capo, { version: song.version ?? 'easy', shift: song.shift ?? null }, (p) => edit(id, p))
  const hasCapo = useStore((s) => s.capo)
  const { screen, recheck } = useSetup({ shapes: arr.shapes, tuning: sheet.tuning, capo, panel })
  const open = leftover(sheet.tuning).flatMap((x, i) => (x ? [stringNumber(i)] : []))
  const [view, setView] = useState<'lyric' | 'play' | number>(sheet.chords.length ? 'lyric' : 0)
  const [at, setAt] = useState(-1)
  const [done, setDone] = useState<Reward | null>(null)
  const [ask, setAsk] = useState(false)
  const tab = typeof view === 'number' ? sheet.tabs[view] : undefined
  const { bpm, beats, strum } = song
  const chart = useMemo<Chart | null>(() => {
    // The tab counts the frets from the capo of the sheet, not from the one the chosen version asks for.
    if (tab) return withTuning({ events: tab.events, beats: tab.beats, meter: 4, bpm, drums: 'rock', tone: 'metal', kind: 'riff' }, sheet.tuning, hasCapo ? sheet.capo : 0)
    if (!flow.length) return null
    const names = flow.map((n) => arr.map[n])
    const bars = beats === 2
      ? Array.from({ length: Math.ceil(names.length / 2) }, (_, i) => `${names[i * 2]} ${names[i * 2 + 1] ?? names[i * 2]}`)
      : names.flatMap((n) => (beats === 8 ? [n, n] : [n]))
    return withTuning(chordChart(bars.join('|'), strum as StrumId, { bpm, tone: version === 'power' ? 'metal' : 'crunch' }), sheet.tuning, capo)
  }, [tab, flow, arr, version, bpm, beats, strum, sheet, capo, hasCapo])
  const starts = useMemo(() => lineStarts(sheet.lines), [sheet])
  const spoken = useMemo(() => sheet.lines.map((l, i) => ({ l, i })).filter(({ l }) => l.kind === 'lyric' && l.chords.length > 0), [sheet])
  if (done) return <Done reward={done} onAgain={() => { recheck(); setDone(null) }} />
  const cur = Math.max(0, spoken.findLastIndex(({ i }) => starts[i] <= Math.max(0, at)))
  const p = t.songs.mine
  const played = (s: number) => {
    check('song')
    setDone(finish(s))
  }
  return (
    <div className="page page-song">
      <header className="tool-head">
        <a className="round" href={href('songs')} aria-label={t.songs.back}><Glyph name="back" /></a>
        <div><h1>{song.title}</h1><p className="muted">{[song.artist, say.tuningName(sheet.tuning)].filter(Boolean).join('. ')}</p></div>
        <span className="tool-actions">
          <a className="link" href={href('songs', 'edit', id)}>{p.edit}</a>
          <button className="round" aria-label={p.remove} onClick={() => setAsk(true)}><Glyph name="trash" /></button>
        </span>
      </header>
      {sheet.chords.length > 0 && open.length > 0 && <p className="hint">{p.skipStrings(open)}</p>}
      {screen ?? <>
      <div className="segmented" role="radiogroup" aria-label={p.view}>
        {sheet.chords.length > 0 && <button role="radio" aria-checked={view === 'lyric'} onClick={() => setView('lyric')}>{p.lyrics}</button>}
        {sheet.chords.length > 0 && <button role="radio" aria-checked={view === 'play'} onClick={() => setView('play')}>{p.withBand}</button>}
        {sheet.tabs.map((x, i) => <button key={i} role="radio" aria-checked={view === i} onClick={() => setView(i)}>{say.tab(x)}</button>)}
      </div>
      {view === 'lyric' ? (
        <div className="song-read">
          <aside>{panel}<ChordStrip shapes={arr.shapes} known={known} /></aside>
          <div>
            {arr.shift !== 0 && sheet.tabs.length > 0 && <p className="hint">{p.tabKey}</p>}
            <Reader song={song} sheet={sheet} map={arr.map} count={flow.length} onTab={(i) => { setView(i); window.scrollTo(0, 0) }} />
          </div>
        </div>
      ) : chart && (
        <Player timeline chart={chart} onEvent={tab ? undefined : (i) => setAt(Math.floor(chart.events[i].beat / beats))} onDone={played}>
          {!tab && (
            <>
              <div className="karaoke">
                {spoken.slice(cur, cur + 2).map(({ l, i }) => l.kind === 'lyric' && <Line key={i} line={l} from={starts[i]} map={arr.map} now={at} />)}
              </div>
              <section className="under"><div>{panel}</div><ChordStrip shapes={arr.shapes} known={known} /></section>
            </>
          )}
        </Player>
      )}
      </>}
      {ask && <Confirm ask={{ title: p.removeTitle, text: p.removeText(song.title, !!account), yes: p.removeYes, act: () => { log.add({ type: 'song', action: 'deleted', id, title: song.title }); remove(id); go('songs') } }} onClose={() => setAsk(false)} />}
    </div>
  )
}
