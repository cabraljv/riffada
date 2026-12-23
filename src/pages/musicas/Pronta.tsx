import { useMemo, useState } from 'react'
import { songById, type Song } from '../../data/songs'
import { PADRAO } from '../../music/afinacao'
import { comAcordes, comAfinacao, uniqueChords } from '../../music/chart'
import { naGravacao } from '../../music/gravada'
import { guessKey } from '../../music/theory'
import type { Reward } from '../../regras/ganhos'
import { href } from '../../router'
import { useStore } from '../../state/store'
import { Glyph } from '../../ui/Glyph'
import { usePracticeClock } from '../../ui/hooks'
import { Player } from '../../ui/Player'
import { useGravacao } from '../../ui/useGravacao'
import { ChordStrip, Done, useArrangement } from './partes'
import { usePreparo } from './Preparo'

export function SongPage({ id }: { id: string }) {
  const song = songById(id)
  if (!song) return <div className="page"><h1>Essa música não está aqui</h1><a className="btn" href={href('musicas')}>Ver músicas</a></div>
  return <BuiltIn song={song} />
}

function BuiltIn({ song }: { song: Song }) {
  usePracticeClock()
  const check = useStore((s) => s.checkSetlist)
  const finish = useStore((s) => s.finishSong)
  const [done, setDone] = useState<Reward | null>(null)
  const names = useMemo(() => uniqueChords(song.chart), [song])
  const sound = useMemo(() => guessKey(song.chart.events.flatMap((e, i, a) => (e.chord && e.chord !== a[i - 1]?.chord ? [e.chord] : []))), [song])
  const { arr, versao, panel, known, capo } = useArrangement(names, sound, 0, { versao: 'original', tom: null })
  const curta = useMemo(() => {
    const same = names.every((n) => arr.map[n] === n)
    return comAfinacao(same ? song.chart : { ...comAcordes(song.chart, arr.map), tone: versao === 'power' ? ('metal' as const) : song.chart.tone }, PADRAO, capo)
  }, [song, names, arr, versao, capo])
  const achada = useGravacao(song.id, arr.tom - (arr.capo - capo))
  const [comGravacao, setComGravacao] = useState(true)
  const usa = comGravacao ? achada : null
  const chart = useMemo(() => (usa ? naGravacao(curta, usa.ligacao, song.chart) : curta), [curta, usa, song])
  const { tela, confere } = usePreparo({ shapes: arr.shapes, afinacao: PADRAO, capo, panel })
  if (done) return <Done reward={done} onAgain={() => { confere(); setDone(null) }} />
  return (
    <div className="page page-song">
      <header className="tool-head">
        <a className="round" href={href('musicas')} aria-label="Voltar para as músicas"><Glyph name="voltar" /></a>
        <div><h1>{song.titulo}</h1><p className="muted">{song.artista}{/[.!?]$/.test(song.artista) ? '' : '.'} {song.sobre}</p></div>
      </header>
      {tela ?? <Player linha chart={chart} gravacao={achada ? { som: usa?.gravacao, on: comGravacao, set: setComGravacao } : undefined} onDone={(s) => { check('musica'); setDone(finish(s)) }}>
        {names.length > 0 && <section className="under"><div>{panel}</div><ChordStrip shapes={arr.shapes} known={known} /></section>}
        {song.loop && <p className="hint">Aqui está só a sequência de acordes, simplificada. Para tocar com a letra, traga a cifra em <a href={href('musicas', 'nova')}>Adicionar uma música nova</a>.</p>}
      </Player>}
    </div>
  )
}
