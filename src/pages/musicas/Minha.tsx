import { useMemo, useState } from 'react'
import { useConta } from '../../conta/conta'
import { log } from '../../log/log'
import { nomeAfinacao, semitons, sobra } from '../../music/afinacao'
import { chordChart, comAfinacao, type Chart, type StrumId } from '../../music/chart'
import { parseSheet } from '../../music/cifra'
import { guessKey, transpose } from '../../music/theory'
import type { Reward } from '../../regras/ganhos'
import { go, href } from '../../router'
import { useStore } from '../../state/store'
import type { ImportedSong } from '../../tipos/salvo'
import { Confirm } from '../../ui/Confirm'
import { Glyph } from '../../ui/Glyph'
import { usePracticeClock } from '../../ui/hooks'
import { Player } from '../../ui/Player'
import { Line, lineStarts } from '../../ui/SheetMusic'
import { Leitor } from './Leitor'
import { ChordStrip, Done, useArrangement } from './partes'
import { usePreparo } from './Preparo'

export function MySong({ id }: { id: string }) {
  const song = useStore((s) => s.musicas.find((m) => m.id === id))
  if (!song) return <div className="page"><h1>Essa música não está neste navegador</h1><a className="btn" href={href('musicas')}>Ver músicas</a></div>
  return <Mine song={song} />
}

function Mine({ song }: { song: ImportedSong }) {
  usePracticeClock()
  const { id } = song
  const conta = useConta((s) => s.nome)
  const remove = useStore((s) => s.removeSong)
  const edit = useStore((s) => s.editSong)
  const check = useStore((s) => s.checkSetlist)
  const finish = useStore((s) => s.finishSong)
  const sheet = useMemo(() => parseSheet(song.texto), [song.texto])
  const flow = useMemo(() => sheet.lines.flatMap((l) => (l.kind === 'letra' ? l.chords.map((c) => c.name) : [])), [sheet])
  // O tom do Cifra Club é o que soa, já com o capotraste.
  const sound = useMemo(() => {
    const shape = guessKey(flow)
    return sheet.tom ?? (shape && transpose(shape, sheet.capo + semitons(sheet.afinacao)))
  }, [sheet, flow])
  const { arr, versao, panel, known, capo } = useArrangement(sheet.chords, sound, sheet.capo, { versao: song.versao ?? 'facil', tom: song.tom ?? null }, (p) => edit(id, p))
  const temCapo = useStore((s) => s.capo)
  const { tela, confere } = usePreparo({ shapes: arr.shapes, afinacao: sheet.afinacao, capo, panel })
  const soltas = sobra(sheet.afinacao).flatMap((x, i) => (x ? [`${6 - i}ª`] : []))
  const [view, setView] = useState<'letra' | 'tocar' | number>(sheet.chords.length ? 'letra' : 0)
  const [at, setAt] = useState(-1)
  const [done, setDone] = useState<Reward | null>(null)
  const [ask, setAsk] = useState(false)
  const tab = typeof view === 'number' ? sheet.tabs[view] : undefined
  const { bpm, tempos, batida } = song
  const chart = useMemo<Chart | null>(() => {
    // A tablatura conta as casas a partir do capotraste da cifra, não do que a versão escolhida pede.
    if (tab) return comAfinacao({ events: tab.events, beats: tab.beats, meter: 4, bpm, drums: 'rock', tone: 'metal', kind: 'riff' }, sheet.afinacao, temCapo ? sheet.capo : 0)
    if (!flow.length) return null
    const names = flow.map((n) => arr.map[n])
    const bars = tempos === 2
      ? Array.from({ length: Math.ceil(names.length / 2) }, (_, i) => `${names[i * 2]} ${names[i * 2 + 1] ?? names[i * 2]}`)
      : names.flatMap((n) => (tempos === 8 ? [n, n] : [n]))
    return comAfinacao(chordChart(bars.join('|'), batida as StrumId, { bpm, tone: versao === 'power' ? 'metal' : 'crunch' }), sheet.afinacao, capo)
  }, [tab, flow, arr, versao, bpm, tempos, batida, sheet, capo, temCapo])
  const starts = useMemo(() => lineStarts(sheet.lines), [sheet])
  const spoken = useMemo(() => sheet.lines.map((l, i) => ({ l, i })).filter(({ l }) => l.kind === 'letra' && l.chords.length > 0), [sheet])
  if (done) return <Done reward={done} onAgain={() => { confere(); setDone(null) }} />
  const cur = Math.max(0, spoken.findLastIndex(({ i }) => starts[i] <= Math.max(0, at)))
  const played = (s: number) => {
    check('musica')
    setDone(finish(s))
  }
  return (
    <div className="page page-song">
      <header className="tool-head">
        <a className="round" href={href('musicas')} aria-label="Voltar para as músicas"><Glyph name="voltar" /></a>
        <div><h1>{song.titulo}</h1><p className="muted">{[song.artista, nomeAfinacao(sheet.afinacao)].filter(Boolean).join('. ')}</p></div>
        <span className="tool-actions">
          <a className="link" href={href('musicas', 'editar', id)}>Editar</a>
          <button className="round" aria-label="Excluir música" onClick={() => setAsk(true)}><Glyph name="lixo" /></button>
        </span>
      </header>
      {sheet.chords.length > 0 && soltas.length > 0 && <p className="hint">Nesta afinação, os desenhos de acorde não valem para a {soltas.join(' e a ')} corda: não toque {soltas.length > 1 ? 'essas' : 'essa'} no acorde.</p>}
      {tela ?? <>
      <div className="segmented" role="radiogroup" aria-label="O que ver">
        {sheet.chords.length > 0 && <button role="radio" aria-checked={view === 'letra'} onClick={() => setView('letra')}>Letra e cifra</button>}
        {sheet.chords.length > 0 && <button role="radio" aria-checked={view === 'tocar'} onClick={() => setView('tocar')}>Tocar com a banda</button>}
        {sheet.tabs.map((t, i) => <button key={i} role="radio" aria-checked={view === i} onClick={() => setView(i)}>{t.nome}</button>)}
      </div>
      {view === 'letra' ? (
        <div className="song-read">
          <aside>{panel}<ChordStrip shapes={arr.shapes} known={known} /></aside>
          <div>
            {arr.tom !== 0 && sheet.tabs.length > 0 && <p className="hint">A tablatura continua no tom da cifra original.</p>}
            <Leitor song={song} sheet={sheet} map={arr.map} count={flow.length} onTab={(i) => { setView(i); window.scrollTo(0, 0) }} />
          </div>
        </div>
      ) : chart && (
        <Player linha chart={chart} onEvent={tab ? undefined : (i) => setAt(Math.floor(chart.events[i].beat / tempos))} onDone={played}>
          {!tab && (
            <>
              <div className="karaoke">
                {spoken.slice(cur, cur + 2).map(({ l, i }) => l.kind === 'letra' && <Line key={i} line={l} from={starts[i]} map={arr.map} now={at} />)}
              </div>
              <section className="under"><div>{panel}</div><ChordStrip shapes={arr.shapes} known={known} /></section>
            </>
          )}
        </Player>
      )}
      </>}
      {ask && <Confirm ask={{ titulo: 'Excluir música?', texto: `"${song.titulo}" sai ${conta ? 'de todos os seus aparelhos' : 'deste navegador'}.`, sim: 'Excluir', faz: () => { log.ev({ tipo: 'musica', acao: 'excluiu', id, titulo: song.titulo }); remove(id); go('musicas') } }} onClose={() => setAsk(false)} />}
    </div>
  )
}
