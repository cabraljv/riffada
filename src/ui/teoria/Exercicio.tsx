import { Texto } from './Formula'
import { useEffect, useMemo, useRef, useState } from 'react'
import { engine } from '../../audio/engine'
import { efeito, ouvido, tocador, type Som } from '../../audio/teoria-sons'
import { FIGURAS, type Mostra, type Question } from '../../data/teoria'
import { SHARPS } from '../../music/escalas'
import { tempoVisivel } from '../../log/tempo'
import { Clock } from '../Clock'
import { Figura } from '../Figura'
import { Glyph } from '../Glyph'
import { useLatest } from '../hooks'
import { Piano, type Mark } from '../Piano'
import { Lona, traca } from './Lona'
import { Melodia, roteiro, Tocar } from './partes'
import { useMovimento, useQuadros, useTocando } from './toque'

type Verdict = 'certo' | 'errado' | null
type Of<T extends Question['t']> = Extract<Question, { t: T }>
type Part<T extends Question['t']> = { q: Of<T>; verdict: Verdict; answer: (ok: boolean) => void }

const OUVIR = 'pergunta'
const MOSTRA = 'resposta'
const pergunta = (clip: number[][], passo?: number, espera?: number) => tocador.tocar(roteiro(OUVIR, { clip, passo, voz: 'piano' }, 'piano', false), espera)

/** Só a onda do que toca: ajuda a ouvir sem entregar a resposta. */
function Escuta({ clip, passo }: { clip: number[][]; passo?: number }) {
  const on = useTocando(OUVIR) !== null
  const mexe = useMovimento()
  // A pergunta de ouvido já chega tocando, se a pessoa já clicou em algo antes.
  useEffect(() => {
    if (engine.ctx?.state === 'running') pergunta(clip, passo, 0.45)
  }, [clip, passo])
  return (
    <button type="button" className={`escuta ${on ? 'on' : ''}`} onClick={() => (on ? tocador.parar() : pergunta(clip, passo))}>
      <Lona rotulo="" className="onda-viva" acorda={on} desenha={({ g, w, h, cor }) => {
        const a = ouvido()
        g.lineWidth = 3
        g.strokeStyle = cor('enxofre')
        if (!on || !a || !mexe) {
          g.globalAlpha = 0.5
          traca(g, w, h / 2, h * 0.12, (x) => Math.sin(x * Math.PI * 12) * Math.sin(x * Math.PI))
          return false
        }
        const s = new Float32Array(1400)
        a.getFloatTimeDomainData(s)
        traca(g, w, h / 2, h * 1.5, (x) => Math.max(-0.31, Math.min(0.31, s[Math.floor(x * 1399)])))
        return true
      }} />
      <span><Glyph name={on ? 'parar' : 'som'} size={26} /> {on ? 'Escute' : 'Ouvir de novo'}</span>
    </button>
  )
}

function Escolha({ q, verdict, answer }: Part<'escolha'>) {
  const [picked, setPicked] = useState(-1)
  const escolhe = (i: number) => {
    if (verdict || !(i in q.opcoes)) return
    setPicked(i)
    answer(i === q.certa)
  }
  const tecla = useLatest((e: KeyboardEvent) => {
    if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-9]$/.test(e.key)) escolhe(Number(e.key) - 1)
  })
  useEffect(() => {
    const f = (e: KeyboardEvent) => tecla.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [tecla])
  return (
    <>
      {q.ouvir && !verdict && <Escuta clip={q.ouvir} passo={q.passo} />}
      <div className="options">
        {q.opcoes.map((o, i) => (
          <button key={o} disabled={!!verdict} className={!verdict ? '' : i === q.certa ? 'right' : i === picked ? 'wrong' : ''} onClick={() => escolhe(i)}><kbd aria-hidden>{i + 1}</kbd>{o}</button>
        ))}
      </div>
    </>
  )
}

/** Teclas: na ordem confere uma a uma; fora de ordem, confere o conjunto ao completar. */
function Teclado({ q, verdict, answer }: Part<'teclado'>) {
  const [got, setGot] = useState<number[]>([])
  const [slip, setSlip] = useState<number | null>(null)
  const mostra = useTocando(MOSTRA)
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
      {q.ouvir && !verdict && <Escuta clip={q.ouvir} />}
      <Piano marks={marks} aceso={mostra?.notas} label="Teclado de resposta" onKey={press} />
      {q.alvo.length > 1 && <p className="casinhas" aria-live="polite" aria-label={`${got.length} de ${q.alvo.length} notas`}>{q.alvo.map((_, i) => <b key={i} className={got[i] !== undefined ? 'on' : ''}>{got[i] !== undefined ? SHARPS[got[i]] : ''}</b>)}</p>}
    </>
  )
}

function Relogio({ q, verdict, answer }: Part<'relogio'>) {
  const [got, setGot] = useState<number[]>([])
  const mostra = useTocando(MOSTRA)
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
      <Clock marks={marks} path={path.length > 2 ? path : []} desenha={!!verdict} aceso={mostra?.notas.length === 1 ? mostra.notas : []} label="Relógio de doze notas" onPick={pick} />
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
      {verdict === 'errado' && <strong className="era">É {q.certa.toLocaleString('pt-BR')}</strong>}
    </form>
  )
}

function Montar({ q, verdict, answer }: Part<'montar'>) {
  const [used, setUsed] = useState<number[]>([])
  const mostra = useTocando(MOSTRA)
  // Uma peça por som: enquanto a resposta toca, a peça da vez acende.
  const acende = q.mostra?.clip.length === q.certa.length ? mostra?.i : undefined
  const add = (i: number) => {
    const next = [...used, i]
    setUsed(next)
    if (next.length < q.certa.length) return efeito.encaixe(used.length)
    answer(next.every((k, n) => q.pecas[k] === q.certa[n]))
  }
  const shown = verdict === 'errado' ? q.certa : used.map((i) => q.pecas[i])
  return (
    <div className="build">
      <ol className={verdict ?? ''} aria-label="Sua sequência">
        {q.certa.map((_, n) => (
          <li key={n}>{shown[n] !== undefined && <button type="button" className={acende === n ? 'on' : ''} disabled={!!verdict} onClick={() => setUsed(used.filter((__, k) => k !== n))} aria-label={`Tirar ${shown[n]}`}>{shown[n]}</button>}</li>
        ))}
      </ol>
      {!verdict && <div className="pieces">{q.pecas.map((p, i) => <button key={i} type="button" className="pill" disabled={used.includes(i)} onClick={() => add(i)}>{p}</button>)}</div>}
    </div>
  )
}

const TEMPO = 0.5
/** O compasso montado, com o pulso por baixo. */
const compasso = (figuras: number[], alvo: number) => {
  let t = 0
  const sons: Som[] = Array.from({ length: Math.ceil(alvo) }, (_, i) => ({ em: i * TEMPO, toca: (at) => engine.click(at, i === 0) }))
  const base = roteiro(MOSTRA, { clip: figuras.flatMap((f) => [[57], ...Array.from({ length: Math.round(f * 4) - 1 }, () => [])]), passo: TEMPO / 4, voz: 'crunch' }, 'crunch', false)
  return { ...base, sons: [...base.sons, ...sons], marcos: figuras.map((f) => { const em = t * TEMPO; t += f; return { em, notas: [] } }) }
}
function Compasso({ q, verdict, answer }: Part<'compasso'>) {
  const [mine, setMine] = useState<number[]>([])
  const mostra = useTocando(MOSTRA)
  const agulha = useRef<HTMLSpanElement>(null)
  const all = [...q.cheio, ...mine]
  const sum = all.reduce((a, b) => a + b, 0)
  useQuadros(!!mostra, () => {
    const p = tocador.posicao()
    if (agulha.current && p !== null) agulha.current.style.transform = `translateX(${Math.min(1, Math.max(0, p / (Math.max(sum, q.alvo) * TEMPO))) * 100}%)`
  })
  const add = (t: number) => {
    const next = [...mine, t]
    setMine(next)
    const s = sum + t
    if (s < q.alvo) return efeito.encaixe(next.length)
    answer(s === q.alvo)
    // O que a pessoa montou, mesmo passando da conta: dá para ouvir a sobra.
    setTimeout(() => vivo.current && tocador.tocar(compasso([...q.cheio, ...next], q.alvo)), 650)
  }
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    return () => void (vivo.current = false)
  }, [])
  return (
    <div className="bar-fill">
      <div className={`bar-box ${verdict ?? ''}`} role="img" aria-label={`${sum} de ${q.alvo} tempos`}>
        {all.map((t, i) => <span key={i} className={`${i < q.cheio.length ? 'given' : 'nova'} ${mostra?.i === i ? 'on' : ''}`} style={{ flexGrow: t }}><Figura tempos={t} /></span>)}
        {sum < q.alvo && <span className="empty" style={{ flexGrow: q.alvo - sum }} />}
        {mostra && <span ref={agulha} className="agulha" />}
      </div>
      {!verdict && (
        <div className="pieces">
          {FIGURAS.slice(1).map((f) => <button key={f.nome} type="button" className="pill figure" onClick={() => add(f.tempos)}><Figura tempos={f.tempos} size={34} /> {f.nome}</button>)}
          {mine.length > 0 && <button type="button" className="link" onClick={() => setMine(mine.slice(0, -1))}>Tirar a última</button>}
        </div>
      )}
      {verdict && <Tocar id={MOSTRA} faz={() => (mostra ? tocador.parar() : tocador.tocar(compasso(all, q.alvo)))}>Ouvir o compasso</Tocar>}
    </div>
  )
}

/** O som que explica a resposta. Teclas e relógio tocam o próprio alvo; pergunta de ouvido repete o que tocou. */
export function mostraDe(q: Question): Mostra | null {
  if (q.mostra) return q.mostra
  if ('ouvir' in q && q.ouvir) return { clip: q.ouvir, passo: 'passo' in q ? q.passo : undefined, voz: 'piano' }
  if (q.t !== 'teclado' && q.t !== 'relogio') return null
  if (q.t === 'teclado' && q.ordem) {
    let m = 59
    return { clip: q.alvo.map((p) => [(m = m + 1 + ((((p - m - 1) % 12) + 12) % 12))]), passo: 0.3, voz: 'piano' }
  }
  if (q.alvo.length === 1) return { clip: [...(q.dado ?? []).map((p) => [60 + p]), [60 + q.alvo[0]]], passo: 0.5, voz: 'piano' }
  const c = [...q.alvo].sort((a, b) => a - b).map((p) => 60 + p)
  return { clip: c.length > 4 ? c.map((m) => [m]) : [...c.map((m) => [m]), c], passo: 0.36, voz: 'piano' }
}

/** Depois da resposta: o desenho do que tocou, aceso junto com o som. */
function Revela({ m, grafia }: { m: Mostra; grafia: string[] }) {
  const toque = useTocando(MOSTRA)
  return <Melodia clip={m.clip} i={toque?.i ?? -1} nomes={m.nomes} grafia={grafia} rotulo="Desenho do que tocou" />
}

/** Uma pergunta de qualquer tipo, com correção na hora e o porquê. */
export function Exercicio({ q, onResposta, onNext, last, seguidas }: { q: Question; onResposta: (ok: boolean) => void; onNext: (ok: boolean, ms: number) => void; last: boolean; seguidas: number }) {
  const [verdict, setVerdict] = useState<Verdict>(null)
  const next = useRef<HTMLButtonElement>(null)
  const [t0] = useState(tempoVisivel)
  const took = useRef(0)
  const answer = (ok: boolean) => {
    took.current = tempoVisivel() - t0
    setVerdict(ok ? 'certo' : 'errado')
    onResposta(ok)
    tocador.parar()
    if (ok) efeito.acerto(seguidas + 1)
    else efeito.erro()
  }
  useEffect(() => {
    if (verdict) next.current?.focus({ preventScroll: true })
  }, [verdict])
  // Sair da pergunta cala o que ela tocava.
  useEffect(() => tocador.parar, [])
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
  const m = useMemo(() => mostraDe(q), [q])
  const toca = (espera?: number) => m && tocador.tocar(roteiro(MOSTRA, m, 'limpo', false), espera)
  // A explicação soa logo depois da reação, sem atropelar.
  useEffect(() => {
    if (verdict) toca(0.6)
  }, [verdict]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`exercise ${verdict ?? ''} ${q.t}`}>
      <h2>{q.pergunta}</h2>
      {body}
      <div className={`why ${verdict ?? ''}`} role="status">
        {verdict && (
          <>
            <p><strong>{verdict === 'errado' ? 'Não foi dessa vez.' : seguidas >= 3 ? `${seguidas} seguidas.` : 'Isso.'}</strong> <Texto>{q.explica}</Texto></p>
            {m && q.t !== 'teclado' && q.t !== 'relogio' && <Revela m={m} grafia={q.explica.match(/[A-G][♯♭]*/g) ?? []} />}
            <div className="row centro">
              {m && <Tocar id={MOSTRA} faz={() => (tocador.estado?.id === MOSTRA ? tocador.parar() : toca())}>Ouvir</Tocar>}
              <button ref={next} className="btn" onClick={() => onNext(verdict === 'certo', took.current)}>{last ? 'Ver resultado' : 'Próxima'}</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
