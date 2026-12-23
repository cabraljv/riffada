import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { engine } from '../audio/engine'
import { tempoVisivel } from '../log/tempo'
import { FIGURAS, type Clip, type Question } from '../data/teoria'
import { SHARPS } from '../music/escalas'
import { Clock } from './Clock'
import { Figura } from './Figura'
import { Glyph } from './Glyph'
import { Piano, type Mark } from './Piano'

type Verdict = 'certo' | 'errado' | null
type Of<T extends Question['t']> = Extract<Question, { t: T }>
type Part<T extends Question['t']> = { q: Of<T>; verdict: Verdict; answer: (ok: boolean) => void }

export function Listen({ clip, passo, children = 'Ouvir' }: { clip: Clip; passo?: number; children?: ReactNode }) {
  // Trecho comprido não continua soando na próxima tela.
  useEffect(() => () => engine.stopClip(), [])
  return <button type="button" className="btn btn-line" onClick={() => engine.clip(clip, passo)}><Glyph name="som" /> {children}</button>
}

function Escolha({ q, verdict, answer }: Part<'escolha'>) {
  const [picked, setPicked] = useState(-1)
  return (
    <>
      {q.ouvir && <Listen clip={q.ouvir} passo={q.passo}>{verdict ? 'Ouvir de novo' : 'Ouvir'}</Listen>}
      <div className="options">
        {q.opcoes.map((o, i) => (
          <button key={o} disabled={!!verdict} className={!verdict ? '' : i === q.certa ? 'right' : i === picked ? 'wrong' : ''} onClick={() => { setPicked(i); answer(i === q.certa) }}>{o}</button>
        ))}
      </div>
    </>
  )
}

/** Teclas: na ordem confere uma a uma; fora de ordem, confere o conjunto ao completar. */
function Teclado({ q, verdict, answer }: Part<'teclado'>) {
  const [got, setGot] = useState<number[]>([])
  const [slip, setSlip] = useState<number | null>(null)
  const press = (p: number) => {
    if (verdict) return
    if (q.ordem) {
      if (p !== q.alvo[got.length]) {
        // Repetir a tecla que acabou de acertar não é erro.
        if (got.length && p === got[got.length - 1]) return
        setSlip(p)
        return answer(false)
      }
      const next = [...got, p]
      setGot(next)
      if (next.length === q.alvo.length) answer(true)
      return
    }
    const next = got.includes(p) ? got.filter((x) => x !== p) : [...got, p]
    setGot(next)
    if (next.length === q.alvo.length) answer(next.every((x) => q.alvo.includes(x)))
  }
  const marks: Partial<Record<number, Mark>> = {}
  q.dado?.forEach((p) => (marks[p] = 'dado'))
  got.forEach((p) => (marks[p] = verdict ? (q.alvo.includes(p) ? 'certo' : 'errado') : 'sel'))
  if (verdict) q.alvo.forEach((p) => (marks[p] = 'certo'))
  if (slip !== null) marks[slip] = 'errado'
  return (
    <>
      {q.ouvir && <Listen clip={q.ouvir}>{verdict ? 'Ouvir de novo' : 'Ouvir'}</Listen>}
      <Piano marks={marks} label="Teclado de resposta" onKey={press} />
      {q.alvo.length > 1 && <p className="muted" aria-live="polite">{got.length} de {q.alvo.length} notas{q.ordem && got.length ? `: ${got.map((p) => SHARPS[p]).join(' ')}` : ''}</p>}
    </>
  )
}

function Relogio({ q, verdict, answer }: Part<'relogio'>) {
  const [got, setGot] = useState<number[]>([])
  const need = q.alvo.length
  const pick = (p: number) => {
    if (verdict) return
    const next = got.includes(p) ? got.filter((x) => x !== p) : [...got, p]
    setGot(next)
    if (next.length === need) answer(next.every((x) => q.alvo.includes(x)))
  }
  const marks: Partial<Record<number, Mark>> = {}
  q.dado?.forEach((p) => (marks[p] = 'dado'))
  got.forEach((p) => (marks[p] = verdict ? (q.alvo.includes(p) ? 'certo' : 'errado') : 'sel'))
  if (verdict) q.alvo.forEach((p) => (marks[p] = 'certo'))
  const path = [...(verdict ? q.alvo : got)].sort((a, b) => a - b)
  return (
    <>
      <Clock marks={marks} path={path.length > 2 ? path : []} label="Relógio de doze notas" onPick={pick} />
      {need > 1 && <p className="muted" aria-live="polite">{got.length} de {need} notas</p>}
    </>
  )
}

function Numero({ q, verdict, answer }: Part<'numero'>) {
  const [v, setV] = useState('')
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => box.current?.focus({ preventScroll: true }), [])
  return (
    <form className={`number ${verdict ?? ''}`} onSubmit={(e) => { e.preventDefault(); if (v.trim() && !verdict) answer(Number(v.replace(/[\s.]/g, '').replace(',', '.')) === q.certa) }}>
      <label><span className="sr">Resposta</span><input ref={box} inputMode="numeric" autoComplete="off" value={v} readOnly={!!verdict} onChange={(e) => setV(e.target.value.replace(/[^\d.,\s]/g, ''))} /></label>
      {q.sufixo && <span>{q.sufixo}</span>}
      {!verdict && <button className="btn" disabled={!v.trim()}>Conferir</button>}
      {verdict === 'errado' && <strong>É {q.certa.toLocaleString('pt-BR')}</strong>}
    </form>
  )
}

function Montar({ q, verdict, answer }: Part<'montar'>) {
  const [used, setUsed] = useState<number[]>([])
  const add = (i: number) => {
    const next = [...used, i]
    setUsed(next)
    if (next.length === q.certa.length) answer(next.every((k, n) => q.pecas[k] === q.certa[n]))
  }
  const shown = verdict === 'errado' ? q.certa : used.map((i) => q.pecas[i])
  return (
    <div className="build">
      <ol className={verdict ?? ''} aria-label="Sua sequência">
        {q.certa.map((_, n) => (
          <li key={n}>{shown[n] !== undefined && <button type="button" disabled={!!verdict} onClick={() => setUsed(used.filter((__, k) => k !== n))} aria-label={`Tirar ${shown[n]}`}>{shown[n]}</button>}</li>
        ))}
      </ol>
      {!verdict && <div className="pieces">{q.pecas.map((p, i) => <button key={i} type="button" className="pill" disabled={used.includes(i)} onClick={() => add(i)}>{p}</button>)}</div>}
    </div>
  )
}

function Compasso({ q, verdict, answer }: Part<'compasso'>) {
  const [mine, setMine] = useState<number[]>([])
  const all = [...q.cheio, ...mine]
  const sum = all.reduce((a, b) => a + b, 0)
  const add = (t: number) => {
    const next = [...mine, t]
    setMine(next)
    const s = sum + t
    if (s >= q.alvo) answer(s === q.alvo)
  }
  return (
    <div className="bar-fill">
      <div className={`bar-box ${verdict ?? ''}`} role="img" aria-label={`${sum} de ${q.alvo} tempos`}>
        {all.map((t, i) => <span key={i} className={i < q.cheio.length ? 'given' : ''} style={{ flexGrow: t }}><Figura tempos={t} /></span>)}
        {sum < q.alvo && <span className="empty" style={{ flexGrow: q.alvo - sum }} />}
      </div>
      {!verdict && (
        <div className="pieces">
          {FIGURAS.slice(1).map((f) => <button key={f.nome} type="button" className="pill figure" onClick={() => add(f.tempos)}><Figura tempos={f.tempos} size={34} /> {f.nome}</button>)}
          {mine.length > 0 && <button type="button" className="link" onClick={() => setMine(mine.slice(0, -1))}>Tirar a última</button>}
        </div>
      )}
    </div>
  )
}

/** Uma pergunta de qualquer tipo, com correção na hora e o porquê. */
export function Exercise({ q, onNext, last }: { q: Question; onNext: (ok: boolean, ms: number) => void; last: boolean }) {
  const [verdict, setVerdict] = useState<Verdict>(null)
  const next = useRef<HTMLButtonElement>(null)
  const [t0] = useState(tempoVisivel)
  const took = useRef(0)
  const answer = (ok: boolean) => {
    took.current = tempoVisivel() - t0
    setVerdict(ok ? 'certo' : 'errado')
    if (ok && !('ouvir' in q && q.ouvir)) engine.clip([[76], [83]], 0.09)
  }
  useEffect(() => {
    if (verdict) next.current?.focus({ preventScroll: true })
  }, [verdict])
  const body = useMemo(() => {
    const common = { verdict, answer }
    switch (q.t) {
      case 'escolha': return <Escolha q={q} {...common} />
      case 'teclado': return <Teclado q={q} {...common} />
      case 'relogio': return <Relogio q={q} {...common} />
      case 'numero': return <Numero q={q} {...common} />
      case 'montar': return <Montar q={q} {...common} />
      case 'compasso': return <Compasso q={q} {...common} />
    }
  }, [q, verdict]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="exercise">
      <h2>{q.pergunta}</h2>
      {body}
      <div className={`why ${verdict ?? ''}`} role="status">
        {verdict && (
          <>
            <p><strong>{verdict === 'certo' ? 'Isso.' : 'Não foi dessa vez.'}</strong> {q.explica}</p>
            <button ref={next} className="btn" onClick={() => onNext(verdict === 'certo', took.current)}>{last ? 'Ver resultado' : 'Próxima'}</button>
          </>
        )}
      </div>
    </div>
  )
}
