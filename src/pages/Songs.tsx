import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { tapTempo } from '../audio/metronome'
import { SONGS } from '../data/songs'
import type { IconName } from '../data/types'
import { chordChart, chordNotes, STRUMS, uniqueChords, type Chart, type StrumId } from '../music/chart'
import { parseSheet, type Sheet } from '../music/cifra'
import { songReady } from '../music/setlist'
import { arrange } from '../music/simplify'
import { chordName, guessKey, transpose, type Chord } from '../music/theory'
import { log } from '../log/log'
import { go, href, useRoute } from '../router'
import type { ImportedSong, Versao } from '../state/progress'
import { useStore, type Reward } from '../state/store'
import { ChordDiagram } from '../ui/ChordDiagram'
import { Confirm } from '../ui/Confirm'
import { Glyph } from '../ui/Glyph'
import { touchActivity, usePracticeClock, useWakeLock } from '../ui/hooks'
import { Icon } from '../ui/Icon'
import { Picks } from '../ui/Patch'
import { Player } from '../ui/Player'
import { Line, lineStarts, SheetMusic } from '../ui/SheetMusic'
import { useMetronome } from '../ui/useMetronome'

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

export function Stepper({ label, value, small, onStep, min = false, max = false }: { label: string; value: string; small: string; onStep: (d: number) => void; min?: boolean; max?: boolean }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button onClick={() => onStep(-1)} disabled={min} aria-label={`${label}: menos`}><Glyph name="menos" /></button>
      <span aria-live="polite"><strong>{value}</strong><small>{small}</small></span>
      <button onClick={() => onStep(1)} disabled={max} aria-label={`${label}: mais`}><Glyph name="mais" /></button>
    </div>
  )
}

/** Versão, tom e capotraste. `sound` é o tom que soa na gravação. */
function useArrangement(names: string[], sound: Chord | null, sheetCapo: number, start: { versao: Versao; tom: number | null }, keep?: (p: { versao: Versao; tom: number | null }) => void) {
  const [versao, setVersao] = useState(start.versao)
  const [tom, setTom] = useState<number | null>(start.tom)
  const useCapo = useStore((s) => s.capo)
  const setPref = useStore((s) => s.set)
  const known = Object.keys(useStore((s) => s.chords))
  const list = known.join()
  const arr = useMemo(() => arrange(names, versao, { known: list.split(',').filter(Boolean), useCapo, sheetCapo, tom }), [names, versao, useCapo, sheetCapo, tom, list])
  // Tom e versão mudam a dificuldade: a evolução de uma música só faz sentido separando os dois.
  useEffect(() => {
    log.contexto({ versao, tom: arr.tom, capo: arr.capo })
    return () => log.contexto({})
  }, [versao, arr])
  const change = (p: { versao?: Versao; tom?: number | null }) => {
    const next = { versao: p.versao ?? versao, tom: p.tom === undefined ? tom : p.tom }
    setVersao(next.versao)
    setTom(next.tom)
    keep?.(next)
    log.ev({ tipo: 'musica', acao: 'arranjo', id: location.hash.split('/').at(-1) ?? '', arranjo: next.versao, tom: next.tom })
  }
  const step = (d: number) => {
    const n = arr.tom + d
    change({ tom: n > 6 ? n - 12 : n < -5 ? n + 12 : n })
  }
  const key = sound && chordName(transpose({ ...sound, quality: sound.quality === 'm' ? 'm' : 'maj', bass: null }, arr.tom))
  const away = Math.abs(arr.tom)
  const diff = arr.tom === 0 ? 'da gravação' : `${arr.tom > 0 ? '+' : '−'}${away} ${away === 1 ? 'semitom' : 'semitons'}`
  const panel = (
    <div className="arrange">
      <div className="segmented" role="radiogroup" aria-label="Versão">
        {([['facil', 'Fácil'], ['power', 'Power chords'], ['original', 'Original']] as const).map(([m, n]) => <button key={m} role="radio" aria-checked={versao === m} onClick={() => change({ versao: m })}>{n}</button>)}
      </div>
      <div className="tool"><span>Tom</span><Stepper label="Tom" value={key ?? (arr.tom === 0 ? 'Original' : `${arr.tom > 0 ? '+' : '−'}${away}`)} small={diff} onStep={step} /></div>
      <p className="arrange-capo">{arr.capo ? <><strong>Capotraste na casa {arr.capo}</strong> para soar nesse tom.</> : 'Sem capotraste.'}{arr.tom !== 0 && ' Junto com a gravação não vai bater.'}</p>
      {tom !== null && (
        <button className="link" onClick={() => change({ tom: null })}>{versao === 'facil' && !useCapo ? 'Escolher o tom mais fácil para mim' : 'Voltar ao tom da gravação'}</button>
      )}
      {versao === 'facil' && <label className="switch"><input type="checkbox" checked={useCapo} onChange={(e) => setPref({ capo: e.target.checked })} /> Tenho capotraste</label>}
    </div>
  )
  return { arr, versao, panel, known }
}

export function SongPage({ id }: { id: string }) {
  const song = SONGS.find((s) => s.id === id)
  if (!song) return <div className="page"><h1>Essa música não está aqui</h1><a className="btn" href={href('musicas')}>Ver músicas</a></div>
  return <BuiltIn song={song} />
}

function BuiltIn({ song }: { song: (typeof SONGS)[number] }) {
  usePracticeClock()
  const check = useStore((s) => s.checkSetlist)
  const finish = useStore((s) => s.finishSong)
  const [done, setDone] = useState<Reward | null>(null)
  const names = useMemo(() => uniqueChords(song.chart), [song])
  const sound = useMemo(() => guessKey(song.chart.events.flatMap((e, i, a) => (e.chord && e.chord !== a[i - 1]?.chord ? [e.chord] : []))), [song])
  const { arr, versao, panel, known } = useArrangement(names, sound, 0, { versao: 'original', tom: null })
  const chart = useMemo(() => {
    const same = names.every((n) => arr.map[n] === n)
    return same ? song.chart : { ...remap(song.chart, arr.map), tone: versao === 'power' ? ('metal' as const) : song.chart.tone }
  }, [song, names, arr, versao])
  if (done) return <Done reward={done} onAgain={() => setDone(null)} />
  return (
    <div className="page page-song">
      <header className="tool-head">
        <a className="round" href={href('musicas')} aria-label="Voltar para as músicas"><Glyph name="voltar" /></a>
        <div><h1>{song.titulo}</h1><p className="muted">{song.artista}. {song.sobre}</p></div>
      </header>
      <Player chart={chart} onDone={(s) => { check('musica'); setDone(finish(s)) }}>
        {names.length > 0 && <section className="under"><div>{panel}</div><ChordStrip shapes={arr.shapes} known={known} /></section>}
        {song.loop && <p className="hint">Aqui está só a sequência de acordes, simplificada. Para tocar com a letra, traga a cifra em <a href={href('musicas', 'nova')}>Adicionar uma música nova</a>.</p>}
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

/** Favorito que lê a cifra aberta no Cifra Club e abre aqui, já preenchida. */
const bookmarklet = () => {
  const app = JSON.stringify(location.href.split('#')[0])
  return `javascript:(()=>{const p=document.querySelector('pre');if(!p)return alert('Abra a página de uma cifra primeiro.');const v=n=>{const e=[...document.querySelectorAll('p')].find(e=>e.textContent.trim()===n);return e?e.parentElement.parentElement.textContent.replace(n,'').trim():''};const t=document.title.split(' - ');const x='Tom: '+v('Tom')+'\\nCapotraste: '+v('Capotraste')+'\\n\\n'+p.textContent;open(${app}+'#/musicas/nova/'+encodeURIComponent(JSON.stringify({t:t[0],a:t[1],x})))})()`
}
function readShared(raw?: string): Partial<ImportedSong> {
  if (!raw) return {}
  try {
    const d = JSON.parse(raw) as Record<string, unknown>
    const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
    return { titulo: text(d.t, 120), artista: text(d.a, 120), texto: text(d.x, 200_000) }
  } catch {
    return {}
  }
}

function CifraClub({ busca, onPaste }: { busca: string; onPaste: (t: string) => void }) {
  const link = useRef<HTMLAnchorElement>(null)
  const [msg, setMsg] = useState('')
  // O React bloqueia endereços javascript:, então o favorito é escrito direto no elemento.
  useEffect(() => link.current?.setAttribute('href', bookmarklet()), [])
  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText()
      if (t.trim()) onPaste(t)
      else setMsg('Não há nada copiado ainda.')
    } catch {
      setMsg('O navegador não deixou ler a área de transferência. Clique na caixa e cole com Ctrl+V.')
    }
  }
  return (
    <section className="cifraclub">
      <h2>Do Cifra Club para cá</h2>
      <ol>
        <li><span>Ache a música.</span> <a className="btn btn-line" target="_blank" rel="noreferrer" href={`https://www.cifraclub.com.br/?q=${encodeURIComponent(busca)}`}>Procurar no Cifra Club</a></li>
        <li><span>Selecione a cifra, copie e volte.</span> <button type="button" data-precisa="aparelho" className="btn btn-line" onClick={() => void paste()}>Colar o que copiei</button></li>
      </ol>
      {msg && <p role="status">{msg}</p>}
      <p className="only-mouse" data-precisa="aparelho">No computador tem um atalho: arraste <a ref={link} className="chip" onClick={(e) => { e.preventDefault(); setMsg('Arraste este botão para a barra de favoritos. Depois é só clicar nele com a cifra aberta.') }}>Tocar no Guitar Tracker</a> para a barra de favoritos e clique nele com a cifra aberta.</p>
    </section>
  )
}

export function ImportSong({ id }: { id?: string }) {
  const shared = useRoute()[2]
  const old = useStore((s) => s.musicas.find((m) => m.id === id))
  const save = useStore((s) => s.saveSong)
  const known = Object.keys(useStore((s) => s.chords))
  const capo = useStore((s) => s.capo)
  const [f, setF] = useState<ImportedSong>(() => old ?? { id: crypto.randomUUID?.() ?? String(Date.now()), titulo: '', artista: '', texto: '', bpm: 90, batida: 'baixo4', tempos: 4, em: Date.now(), ...(id ? {} : readShared(shared)) })
  // A cifra que veio pelo favorito já está no formulário; tira ela do endereço.
  useEffect(() => {
    if (shared && !id) history.replaceState(null, '', href('musicas', 'nova'))
  }, [shared, id])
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
      <form onSubmit={(e) => { e.preventDefault(); if (ok) { log.ev({ tipo: 'musica', acao: old ? 'editou' : 'adicionou', id: f.id, titulo: f.titulo, artista: f.artista, acordes: sheet.chords }); save({ ...f, titulo: f.titulo.trim() || 'Sem título' }); go('musicas', 'minha', f.id) } }}>
        <div className="fields">
          <label>Nome da música<input value={f.titulo} onChange={(e) => set({ titulo: e.target.value })} /></label>
          <label>Artista<input value={f.artista} onChange={(e) => set({ artista: e.target.value })} /></label>
        </div>
        {!old && <CifraClub busca={`${f.titulo} ${f.artista}`.trim()} onPaste={(texto) => set({ texto })} />}
        <label className="paste">Cifra ou tablatura
          <textarea rows={14} spellCheck={false} placeholder={SAMPLE} value={f.texto} onChange={(e) => set({ texto: e.target.value })} />
        </label>
        <div className="import-result" aria-live="polite">
          {!f.texto.trim() ? <p>Sem uma cifra à mão? <button type="button" className="link" onClick={() => set({ texto: SAMPLE, titulo: f.titulo || 'Exemplo' })}>Usar um exemplo</button></p>
          : !ok ? <p className="error">Não achei acordes nem tablatura nesse texto. Os acordes precisam ficar numa linha só deles, acima da letra.</p>
          : (
            <>
              <p>
                {sheet.chords.length > 0 && <>Achei {sheet.chords.length} {sheet.chords.length === 1 ? 'acorde' : 'acordes'}: {sheet.chords.join(', ')}. </>}
                {sheet.tabs.length > 0 && <>{sheet.tabs.length === 1 ? 'Achei 1 tablatura. ' : `Achei ${sheet.tabs.length} tablaturas. `}</>}
                {sheet.capo > 0 && <>Capotraste na casa {sheet.capo}. </>}
              </p>
              {sheet.chords.length > 0 && <><p>Na versão fácil você só precisa de:</p><ChordStrip shapes={easy.shapes} known={known} /></>}
            </>
          )}
        </div>
        <details className="more-fields">
          <summary>Andamento e batida</summary>
          <div className="fields">
            <label>Andamento (bpm)<input type="number" min={40} max={220} value={f.bpm} onChange={(e) => set({ bpm: +e.target.value })} onBlur={() => set({ bpm: Math.min(220, Math.max(40, f.bpm || 90)) })} /></label>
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
        </details>
        <button className="btn btn-big" disabled={!ok}>{old ? 'Salvar mudanças' : 'Salvar e abrir'}</button>
      </form>
    </div>
  )
}

/** Rola a página no ritmo da música. Rolar com a mão no meio não atrapalha. */
function useAutoScroll(on: boolean, seconds: number, target: RefObject<HTMLElement | null>, stop: () => void) {
  useEffect(() => {
    if (!on) return
    let raf = 0
    let last = performance.now()
    let rest = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      touchActivity()
      const el = target.current
      if (!el) return
      rest += (Math.min(100, now - last) / 1000) * (el.offsetHeight / Math.max(20, seconds))
      last = now
      const px = Math.floor(rest)
      if (px) {
        rest -= px
        window.scrollBy({ top: px, behavior: 'instant' })
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1) stop()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [on, seconds]) // eslint-disable-line react-hooks/exhaustive-deps
}

const PACES = [0.5, 0.75, 1, 1.25, 1.5, 2]

/** Leitura como no Cifra Club: letra com acordes, rolagem, metrônomo e tamanho da letra. */
function Reader({ song, sheet, map, count, onTab }: { song: ImportedSong; sheet: Sheet; map: Record<string, string>; count: number; onTab: (i: number) => void }) {
  const edit = useStore((s) => s.editSong)
  const body = useRef<HTMLDivElement>(null)
  const [roll, setRoll] = useState(false)
  const [pace, setPace] = useState(1)
  const [chords, setChords] = useState(true)
  const [measure] = useState(tapTempo)
  const metro = useMetronome(song.bpm, 4)
  const scale = song.letra ?? 1
  const lines = sheet.lines.filter((l) => l.kind === 'letra').length
  useAutoScroll(roll, (count ? (count * song.tempos * 60) / song.bpm : lines * 4) / pace, body, () => setRoll(false))
  useWakeLock(roll || metro.on)
  const setBpm = (bpm: number) => edit(song.id, { bpm: Math.min(220, Math.max(40, bpm)) })
  return (
    <>
      <div className="read-size">
        <Stepper label="Tamanho da letra" value={`${Math.round(scale * 100)}%`} small="letra" min={scale <= 0.8} max={scale >= 1.8} onStep={(d) => edit(song.id, { letra: Math.round((scale + d * 0.1) * 10) / 10 })} />
        <button className="pill" aria-pressed={chords} onClick={() => setChords(!chords)}>Acordes</button>
      </div>
      <div ref={body}><SheetMusic sheet={sheet} map={map} scale={scale} chords={chords} onTab={onTab} /></div>
      <div className="read-bar" role="toolbar" aria-label="Leitura">
        <div>
          <button className="pill" aria-pressed={roll} onClick={() => setRoll(!roll)}><Glyph name={roll ? 'parar' : 'rolar'} size={20} /> Rolar</button>
          <Stepper label="Velocidade da rolagem" value={`${pace}x`.replace('.', ',')} small="rolagem" min={pace === PACES[0]} max={pace === PACES[PACES.length - 1]} onStep={(d) => setPace(PACES[PACES.indexOf(pace) + d])} />
        </div>
        <div>
          <button className="pill" aria-pressed={metro.on} onClick={metro.toggle}>
            <span className="tiny-leds" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} className={metro.beat === i ? 'on' : ''} />)}</span> Metrônomo
          </button>
          <Stepper label="Andamento" value={String(song.bpm)} small="bpm" min={song.bpm <= 40} max={song.bpm >= 220} onStep={(d) => setBpm(song.bpm + d * 2)} />
          <button className="pill" title="Toque três vezes no ritmo da música" onClick={() => { const v = measure(); if (v) setBpm(v) }}>Bater</button>
        </div>
      </div>
    </>
  )
}

export function MySong({ id }: { id: string }) {
  const song = useStore((s) => s.musicas.find((m) => m.id === id))
  if (!song) return <div className="page"><h1>Essa música não está neste navegador</h1><a className="btn" href={href('musicas')}>Ver músicas</a></div>
  return <Mine song={song} />
}

function Mine({ song }: { song: ImportedSong }) {
  usePracticeClock()
  const { id } = song
  const remove = useStore((s) => s.removeSong)
  const edit = useStore((s) => s.editSong)
  const check = useStore((s) => s.checkSetlist)
  const finish = useStore((s) => s.finishSong)
  const sheet = useMemo(() => parseSheet(song.texto), [song.texto])
  const flow = useMemo(() => sheet.lines.flatMap((l) => (l.kind === 'letra' ? l.chords.map((c) => c.name) : [])), [sheet])
  // O tom do Cifra Club é o que soa, já com o capotraste.
  const sound = useMemo(() => {
    const shape = guessKey(flow)
    return sheet.tom ?? (shape && transpose(shape, sheet.capo))
  }, [sheet, flow])
  const { arr, versao, panel, known } = useArrangement(sheet.chords, sound, sheet.capo, { versao: song.versao ?? 'facil', tom: song.tom ?? null }, (p) => edit(id, p))
  const [view, setView] = useState<'letra' | 'tocar' | number>(sheet.chords.length ? 'letra' : 0)
  const [at, setAt] = useState(-1)
  const [done, setDone] = useState<Reward | null>(null)
  const [ask, setAsk] = useState(false)
  const tab = typeof view === 'number' ? sheet.tabs[view] : undefined
  const { bpm, tempos, batida } = song
  const chart = useMemo<Chart | null>(() => {
    if (tab) return { events: tab.events, beats: tab.beats, meter: 4, bpm, drums: 'rock', tone: 'metal', kind: 'riff' }
    if (!flow.length) return null
    const names = flow.map((n) => arr.map[n])
    const bars = tempos === 2
      ? Array.from({ length: Math.ceil(names.length / 2) }, (_, i) => `${names[i * 2]} ${names[i * 2 + 1] ?? names[i * 2]}`)
      : names.flatMap((n) => (tempos === 8 ? [n, n] : [n]))
    return chordChart(bars.join('|'), batida as StrumId, { bpm, tone: versao === 'power' ? 'metal' : 'crunch' })
  }, [tab, flow, arr, versao, bpm, tempos, batida])
  const starts = useMemo(() => lineStarts(sheet.lines), [sheet])
  const spoken = useMemo(() => sheet.lines.map((l, i) => ({ l, i })).filter(({ l }) => l.kind === 'letra' && l.chords.length > 0), [sheet])
  if (done) return <Done reward={done} onAgain={() => setDone(null)} />
  const cur = Math.max(0, spoken.findLastIndex(({ i }) => starts[i] <= Math.max(0, at)))
  const played = (s: number) => {
    check('musica')
    setDone(finish(s))
  }
  return (
    <div className="page page-song">
      <header className="tool-head">
        <a className="round" href={href('musicas')} aria-label="Voltar para as músicas"><Glyph name="voltar" /></a>
        <div><h1>{song.titulo}</h1><p className="muted">{song.artista}</p></div>
        <span className="tool-actions">
          <a className="link" href={href('musicas', 'editar', id)}>Editar</a>
          <button className="round" aria-label="Excluir música" onClick={() => setAsk(true)}><Glyph name="lixo" /></button>
        </span>
      </header>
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
            <Reader song={song} sheet={sheet} map={arr.map} count={flow.length} onTab={(i) => { setView(i); window.scrollTo(0, 0) }} />
          </div>
        </div>
      ) : chart && (
        <Player chart={chart} onEvent={tab ? undefined : (i) => setAt(Math.floor(chart.events[i].beat / tempos))} onDone={played}>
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
      {ask && <Confirm ask={{ titulo: 'Excluir música?', texto: `"${song.titulo}" sai deste navegador.`, sim: 'Excluir', faz: () => { log.ev({ tipo: 'musica', acao: 'excluiu', id, titulo: song.titulo }); remove(id); go('musicas') } }} onClose={() => setAsk(false)} />}
    </div>
  )
}
