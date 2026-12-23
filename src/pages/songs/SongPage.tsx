import { useMemo, useState } from 'react'
import { songById, type Song } from '../../data/songs'
import { STANDARD } from '../../music/tuning'
import { withChords, withTuning, uniqueChords } from '../../music/chart'
import { onRecording } from '../../music/recorded'
import { guessKey } from '../../music/theory'
import type { Reward } from '../../rules/earnings'
import { href } from '../../router'
import { useStore } from '../../state/store'
import { Glyph } from '../../ui/Glyph'
import { usePracticeClock } from '../../ui/hooks'
import { Player } from '../../ui/Player'
import { useStorageStatus } from '../../ui/useRecording'
import { ChordStrip, Done, useArrangement } from './parts'
import { useSetup } from './useSetup'

export function SongPage({ id }: { id: string }) {
  const song = songById(id)
  if (!song) return <div className="page"><h1>Essa música não está aqui</h1><a className="btn" href={href('songs')}>Ver músicas</a></div>
  return <BuiltIn song={song} />
}

function BuiltIn({ song }: { song: Song }) {
  usePracticeClock()
  const check = useStore((s) => s.checkSetlist)
  const finish = useStore((s) => s.finishSong)
  const [done, setDone] = useState<Reward | null>(null)
  const names = useMemo(() => uniqueChords(song.chart), [song])
  const sound = useMemo(() => guessKey(song.chart.events.flatMap((e, i, a) => (e.chord && e.chord !== a[i - 1]?.chord ? [e.chord] : []))), [song])
  const { arr, version, panel, known, capo } = useArrangement(names, sound, 0, { version: 'original', shift: null })
  const short = useMemo(() => {
    const same = names.every((n) => arr.map[n] === n)
    return withTuning(same ? song.chart : { ...withChords(song.chart, arr.map), tone: version === 'power' ? ('metal' as const) : song.chart.tone }, STANDARD, capo)
  }, [song, names, arr, version, capo])
  const found = useStorageStatus(song.id, arr.shift - (arr.capo - capo))
  const [withRecording, setWithRecording] = useState(true)
  const inUse = withRecording ? found : null
  const chart = useMemo(() => (inUse ? onRecording(short, inUse.link, song.chart) : short), [short, inUse, song])
  const { screen, recheck } = useSetup({ shapes: arr.shapes, tuning: STANDARD, capo, panel })
  if (done) return <Done reward={done} onAgain={() => { recheck(); setDone(null) }} />
  return (
    <div className="page page-song">
      <header className="tool-head">
        <a className="round" href={href('songs')} aria-label="Voltar para as músicas"><Glyph name="back" /></a>
        <div><h1>{song.title}</h1><p className="muted">{song.artist}{/[.!?]$/.test(song.artist) ? '' : '.'} {song.about}</p></div>
      </header>
      {screen ?? <Player timeline chart={chart} recording={found ? { sound: inUse?.recording, on: withRecording, set: setWithRecording } : undefined} onDone={(s) => { check('song'); setDone(finish(s)) }}>
        {names.length > 0 && <section className="under"><div>{panel}</div><ChordStrip shapes={arr.shapes} known={known} /></section>}
        {song.loop && <p className="hint">Aqui está só a sequência de acordes, simplificada. Para tocar com a letra, traga a cifra em <a href={href('songs', 'new')}>Adicionar uma música nova</a>.</p>}
      </Player>}
    </div>
  )
}
