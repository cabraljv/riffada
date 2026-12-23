import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { SONGS } from '../data/songs'
import type { IconName } from '../data/types'
import { chordChart, chordNotes, STRUMS, uniqueChords, type Chart, type StrumId } from '../music/chart'
import { parseSheet } from '../music/cifra'
import { songReady } from '../music/setlist'
import { arrange, type Mode } from '../music/simplify'
import { go, href } from '../router'
import type { ImportedSong } from '../state/progress'
import { useStore, type Reward } from '../state/store'
import { ChordDiagram } from '../ui/ChordDiagram'
import { Glyph } from '../ui/Glyph'
import { usePracticeClock } from '../ui/hooks'
import { Icon } from '../ui/Icon'
import { Picks } from '../ui/Patch'
import { Player } from '../ui/Player'

const LEVEL = ['', 'Fácil', 'Médio', 'Difícil']
const COVER: IconName[] = ['vinil', 'fita']

function Shelf({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return <section className="shelf"><h2>{titulo}</h2><p className="muted">{texto}</p><div className="songs">{children}</div></section>
}

export function Songs() {
  const chords = useStore((s) => s.chords)
  const mine = useStore((s) => s.musicas)
  const known = Object.keys(chords)
  const ready = (id: string) => {
    const s = SONGS.find((x) => x.id === id)!
    if (s.tipo === 'riff') return LEVEL[s.nivel]
    const all = uniqueChords(s.chart)
    const n = all.filter((c) => known.includes(c)).length
    return n === all.length ? 'Você já sabe todos os acordes' : `Você sabe ${n} de ${all.length} acordes`
  }
  const card = (s: (typeof SONGS)[number]) => (
    <a key={s.id} className="song" href={href('musicas', s.id)}>
      <Icon name={s.tipo === 'riff' ? COVER[1] : COVER[0]} size={84} />
      <span><strong>{s.titulo}</strong><small>{s.artista}</small><em className={songReady(s, known) === 1 ? 'ready' : ''}>{ready(s.id)}</em></span>
    </a>
  )
  const byReady = [...SONGS].filter((s) => s.tipo === 'acordes').sort((a, b) => songReady(b, known) - songReady(a, known))
  return (
    <div className="page">
      <header className="page-head"><h1>Músicas</h1></header>
      <a className="import-cta" href={href('musicas', 'nova')}>
        <Icon name="cabo" size={112} />
        <span><strong>Adicionar uma música nova</strong><span>Cole a cifra ou a tablatura. O app acha o jeito mais fácil de tocar com os acordes que você já sabe.</span></span>
        <Glyph name="mais" size={30} />
      </a>
      {mine.length > 0 && (
        <Shelf titulo="Suas músicas" texto="Guardadas só neste navegador.">
          {mine.map((s) => <a key={s.id} className="song" href={href('musicas', 'minha', s.id)}><Icon name="fita" size={84} /><span><strong>{s.titulo}</strong><small>{s.artista || 'Sem artista'}</small></span></a>)}
        </Shelf>
      )}
      <Shelf titulo="Com acordes" texto="As mais próximas do que você já sabe vêm primeiro.">{byReady.map(card)}</Shelf>
      <Shelf titulo="Riffs e melodias" texto="Uma nota por vez. Música clássica fica ótima com distorção.">{SONGS.filter((s) => s.tipo === 'riff').map(card)}</Shelf>
    </div>
  )
}

const remap = (chart: Chart, map: Record<string, string>): Chart => ({
  ...chart,
  events: chart.events.map((e) => (e.chord ? { ...e, chord: map[e.chord] ?? e.chord, notes: chordNotes(map[e.chord] ?? e.chord) } : e)),
})

function ChordStrip({ shapes, known }: { shapes: string[]; known: string[] }) {
  return (
    <div className="strip">
      {shapes.map((c) => (
        <a key={c} href={href('acordes', c)} className={known.includes(c) ? 'known' : ''}>
          <strong>{c}</strong><ChordDiagram name={c} width={88} /><small>{known.includes(c) ? 'Você já sabe' : 'Novo'}</small>
        </a>
      ))}
    </div>
  )
}

function Done({ reward: r, onAgain }: { reward: Reward; onAgain: () => void }) {
  return (
    <div className="finish">
      <Icon name="chifres" size={180} loop />
      <h1>Bis, bis, bis</h1>
      <Picks n={r.palhetas} size={40} />
      <p className="finish-fans">Mais {r.fas} fãs.</p>
      <div className="row"><button className="btn btn-line" onClick={onAgain}>Tocar de novo</button><a className="btn" href={href('musicas')}>Ver outras músicas</a></div>
    </div>
  )
}
function ModePicker({ mode, setMode, arr, capo, setCapo }: { mode: Mode; setMode: (m: Mode) => void; arr: ReturnType<typeof arrange>; capo: boolean; setCapo: (v: boolean) => void }) {
  const text =
    mode === 'power' ? 'Só power chords, no tom da gravação. Uma forma de mão para a música inteira.'
    : mode === 'original' ? (arr.capo ? `Como na cifra, com capotraste na casa ${arr.capo}.` : 'Como na cifra, sem trocar nada.')
    : arr.capo ? `Capotraste na casa ${arr.capo}. Assim você toca junto com a gravação.`
    : arr.shift ? `Tom ${Math.abs(arr.shift)} ${Math.abs(arr.shift) === 1 ? 'semitom' : 'semitons'} ${arr.shift < 0 ? 'abaixo' : 'acima'} da gravação. Ótimo para tocar sozinho.`
    : 'Mesmo tom da gravação, com os acordes mais simples.'
  return (
    <div className="mode">
      <div className="segmented" role="radiogroup" aria-label="Versão">
        {([['facil', 'Versão fácil'], ['power', 'Power chords'], ['original', 'Original']] as const).map(([m, n]) => <button key={m} role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>{n}</button>)}
      </div>
      <p aria-live="polite">{text}</p>
      {mode === 'facil' && <label className="switch"><input type="checkbox" checked={capo} onChange={(e) => setCapo(e.target.checked)} /> Tenho capotraste</label>}
    </div>
  )
}

export function SongPage({ id }: { id: string }) {
  usePracticeClock()
  const song = SONGS.find((s) => s.id === id)
  const chords = useStore((s) => s.chords)
  const capo = useStore((s) => s.capo)
  const setPref = useStore((s) => s.set)
  const check = useStore((s) => s.checkSetlist)
  const [mode, setMode] = useState<Mode>('original')
  const [done, setDone] = useState<Reward | null>(null)
  const finish = useStore((s) => s.finishSong)
  const known = Object.keys(chords)
  const names = useMemo(() => (song ? uniqueChords(song.chart) : []), [song])
  const arr = useMemo(() => arrange(names, mode, { known, useCapo: capo }), [names, mode, capo, known.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const chart = useMemo(() => song && (mode === 'original' ? song.chart : { ...remap(song.chart, arr.map), tone: mode === 'power' ? ('metal' as const) : song.chart.tone }), [song, arr, mode])
  if (!song || !chart) return <div className="page"><h1>Essa música não está aqui</h1><a className="btn" href={href('musicas')}>Ver músicas</a></div>
  if (done) return <Done reward={done} onAgain={() => setDone(null)} />
  return (
    <div className="page page-song">
      <header className="tool-head">
        <a className="round" href={href('musicas')} aria-label="Voltar para as músicas"><Glyph name="voltar" /></a>
        <div><h1>{song.titulo}</h1><p className="muted">{song.artista}. {song.sobre}</p></div>
      </header>
      {song.tipo === 'acordes' && <ModePicker mode={mode} setMode={setMode} arr={arr} capo={capo} setCapo={(v) => setPref({ capo: v })} />}
      <Player chart={chart} onDone={(s) => { check('musica'); setDone(finish(s)) }}>
        {names.length > 0 && <ChordStrip shapes={mode === 'original' ? names : arr.shapes} known={known} />}
        {song.loop && <p className="hint">Aqui está só a sequência de acordes, simplificada. Para tocar com a letra, cole a cifra em Adicionar uma música nova.</p>}
      </Player>
    </div>
  )
}

const SAMPLE = `[Intro] Am  F  C  G

[Verso]
Am              F
Escreva a letra aqui embaixo
C               G
e os acordes na linha de cima

[Solo]
e|-----------------|
B|-----5-8-5-------|
G|-5-7-------7-5---|
D|---------------7-|
A|-----------------|
E|-----------------|`

export function ImportSong({ id }: { id?: string }) {
  const old = useStore((s) => s.musicas.find((m) => m.id === id))
  const save = useStore((s) => s.saveSong)
  const known = Object.keys(useStore((s) => s.chords))
  const capo = useStore((s) => s.capo)
  const [f, setF] = useState<ImportedSong>(() => old ?? { id: crypto.randomUUID?.() ?? String(Date.now()), titulo: '', artista: '', texto: '', bpm: 90, batida: 'baixo4', tempos: 4, em: Date.now() })
  const sheet = useMemo(() => parseSheet(f.texto), [f.texto])
  const easy = useMemo(() => arrange(sheet.chords, 'facil', { known, useCapo: capo, sheetCapo: sheet.capo }), [sheet, capo, known.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const ok = sheet.chords.length > 0 || sheet.tabs.length > 0
  const set = (p: Partial<ImportedSong>) => setF((x) => ({ ...x, ...p }))
  return (
    <div className="page page-import">
      <header className="tool-head">
        <a className="round" href={href('musicas')} aria-label="Voltar para as músicas"><Glyph name="voltar" /></a>
        <h1>{old ? 'Editar música' : 'Música nova'}</h1>
      </header>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) { save({ ...f, titulo: f.titulo.trim() || 'Sem título' }); go('musicas', 'minha', f.id) } }}>
        <div className="fields">
          <label>Nome da música<input value={f.titulo} onChange={(e) => set({ titulo: e.target.value })} /></label>
          <label>Artista<input value={f.artista} onChange={(e) => set({ artista: e.target.value })} /></label>
          <label>Andamento (bpm)<input type="number" min={40} max={220} value={f.bpm} onChange={(e) => set({ bpm: Math.min(220, Math.max(40, +e.target.value || 90)) })} /></label>
          <label>Batida
            <select value={f.batida} onChange={(e) => set({ batida: e.target.value })}>
              {Object.entries(STRUMS).filter(([, s]) => s.meter === 4).map(([k, s]) => <option key={k} value={k}>{s.nome}</option>)}
            </select>
          </label>
          <label>Duração de cada acorde
            <select value={f.tempos} onChange={(e) => set({ tempos: +e.target.value })}>
              <option value={2}>Meio compasso</option><option value={4}>Um compasso</option><option value={8}>Dois compassos</option>
            </select>
          </label>
        </div>
        <label className="paste">Cifra ou tablatura
          <textarea rows={14} spellCheck={false} placeholder={SAMPLE} value={f.texto} onChange={(e) => set({ texto: e.target.value })} />
        </label>
        <div className="import-result" aria-live="polite">
          {!f.texto.trim() ? <p>Abra a música no seu site de cifras, copie tudo e cole aqui. <button type="button" className="link" onClick={() => set({ texto: SAMPLE, titulo: f.titulo || 'Exemplo' })}>Usar um exemplo</button></p>
          : !ok ? <p className="error">Não achei acordes nem tablatura nesse texto. Os acordes precisam ficar numa linha só deles, acima da letra.</p>
          : (
            <>
              <p>
                {sheet.chords.length > 0 && <>Achei {sheet.chords.length} acordes: {sheet.chords.join(', ')}. </>}
                {sheet.tabs.length > 0 && <>{sheet.tabs.length === 1 ? 'Achei 1 trecho de tablatura. ' : `Achei ${sheet.tabs.length} trechos de tablatura. `}</>}
                {sheet.capo > 0 && <>Capotraste na casa {sheet.capo}. </>}
              </p>
              {sheet.chords.length > 0 && <><p>Na versão fácil você só precisa de:</p><ChordStrip shapes={easy.shapes} known={known} /></>}
            </>
          )}
        </div>
        <button className="btn btn-big" disabled={!ok}>{old ? 'Salvar mudanças' : 'Salvar e tocar'}</button>
      </form>
    </div>
  )
}

export function MySong({ id }: { id: string }) {
  usePracticeClock()
  const song = useStore((s) => s.musicas.find((m) => m.id === id))
  const remove = useStore((s) => s.removeSong)
  const known = Object.keys(useStore((s) => s.chords))
  const capo = useStore((s) => s.capo)
  const setPref = useStore((s) => s.set)
  const check = useStore((s) => s.checkSetlist)
  const [mode, setMode] = useState<Mode>('facil')
  const sheet = useMemo(() => parseSheet(song?.texto ?? ''), [song?.texto])
  const [part, setPart] = useState(sheet.chords.length ? -1 : 0)
  const [at, setAt] = useState(-1)
  const [done, setDone] = useState<Reward | null>(null)
  const finish = useStore((s) => s.finishSong)
  const arr = useMemo(() => arrange(sheet.chords, mode, { known, useCapo: capo, sheetCapo: sheet.capo }), [sheet, mode, capo, known.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const flow = useMemo(() => sheet.lines.flatMap((l) => (l.kind === 'letra' ? l.chords.map((c) => c.name) : [])), [sheet])
  const chart = useMemo<Chart | null>(() => {
    if (!song) return null
    const tab = part >= 0 ? sheet.tabs[part] : undefined
    if (tab) return { events: tab.events, beats: tab.beats, meter: 4, bpm: song.bpm, drums: 'rock', tone: 'metal', kind: 'riff' }
    if (!flow.length) return null
    const names = flow.map((n) => arr.map[n])
    const bars = song.tempos === 2
      ? Array.from({ length: Math.ceil(names.length / 2) }, (_, i) => `${names[i * 2]} ${names[i * 2 + 1] ?? names[i * 2]}`)
      : names.flatMap((n) => (song.tempos === 8 ? [n, n] : [n]))
    return chordChart(bars.join('|'), song.batida as StrumId, { bpm: song.bpm, tone: mode === 'power' ? 'metal' : 'crunch' })
  }, [song, sheet, part, flow, arr, mode])
  // A letra acompanha o acorde atual dentro da própria caixa, sem mexer na página.
  const paper = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const line = paper.current?.querySelector('.now')?.closest<HTMLElement>('.line')
    if (line) paper.current!.scrollTo({ top: line.offsetTop - paper.current!.clientHeight / 3, behavior: 'smooth' })
  }, [at])
  if (!song) return <div className="page"><h1>Essa música não está neste navegador</h1><a className="btn" href={href('musicas')}>Ver músicas</a></div>
  if (done) return <Done reward={done} onAgain={() => setDone(null)} />
  let n = -1
  return (
    <div className="page page-song">
      <header className="tool-head">
        <a className="round" href={href('musicas')} aria-label="Voltar para as músicas"><Glyph name="voltar" /></a>
        <div><h1>{song.titulo}</h1><p className="muted">{song.artista}</p></div>
        <span className="tool-actions">
          <a className="link" href={href('musicas', 'editar', id)}>Editar</a>
          <button data-precisa="aparelho" className="round" aria-label="Excluir música" onClick={() => { if (confirm(`Excluir "${song.titulo}"?`)) { remove(id); go('musicas') } }}><Glyph name="lixo" /></button>
        </span>
      </header>
      {sheet.tabs.length > 0 && sheet.chords.length + sheet.tabs.length > 1 && (
        <div className="segmented" role="radiogroup" aria-label="Parte">
          {sheet.chords.length > 0 && <button role="radio" aria-checked={part === -1} onClick={() => setPart(-1)}>Acordes</button>}
          {sheet.tabs.map((t, i) => <button key={i} role="radio" aria-checked={part === i} onClick={() => setPart(i)}>{t.nome}</button>)}
        </div>
      )}
      {part === -1 && <ModePicker mode={mode} setMode={setMode} arr={arr} capo={capo} setCapo={(v) => setPref({ capo: v })} />}
      {chart && (
        <Player chart={chart} onEvent={(i) => setAt(part === -1 ? Math.floor(chart.events[i].beat / song.tempos) : -1)} onDone={(s) => { check('musica'); setDone(finish(s)) }}>
          {part === -1 && (
            <>
              <div className="sheet-music" ref={paper}>
                {sheet.lines.map((l, i) =>
                  l.kind === 'secao' ? <h3 key={i}>{l.text}</h3> : (
                    <div key={i} className="line">
                      {l.chords.length > 0 && <Chords marks={l.chords} from={(n += l.chords.length) - l.chords.length + 1} at={at} map={arr.map} />}
                      {l.text && <span>{l.text}</span>}
                    </div>
                  ),
                )}
              </div>
              <ChordStrip shapes={arr.shapes} known={known} />
            </>
          )}
        </Player>
      )}
    </div>
  )
}

/** Acordes na coluna certa em cima da letra, sem encavalar quando o nome novo é mais comprido. */
function Chords({ marks, from, at, map }: { marks: { col: number; name: string }[]; from: number; at: number; map: Record<string, string> }) {
  let col = 0
  return (
    <span className="line-chords">
      {marks.map((m, k) => {
        const gap = Math.max(k ? 1 : 0, m.col - col)
        const name = map[m.name]
        col += gap + name.length
        const now = from + k === at
        return <span key={k}>{' '.repeat(gap)}<b className={now ? 'now' : ''}>{name}</b></span>
      })}
    </span>
  )
}
