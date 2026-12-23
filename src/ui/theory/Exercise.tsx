import { MathText } from './Formula'
import { useEffect, useMemo, useRef, useState } from 'react'
import { engine } from '../../audio/engine'
import { effect, analyser, player, type Sound } from '../../audio/theory-sounds'
import { NOTE_VALUES, type Showcase, type Question } from '../../data/theory'
import { SHARPS } from '../../music/scales'
import { visibleTime } from '../../log/visible-time'
import { Clock } from '../Clock'
import { NoteValue } from '../NoteValue'
import { Glyph } from '../Glyph'
import { useLatest } from '../hooks'
import { Piano, type Mark } from '../Piano'
import { Canvas, trace } from './Canvas'
import { Melody, script, PlayButton } from './parts'
import { useMotion, useFrames, usePlayingId } from './playback'

type Verdict = 'right' | 'wrong' | null
type Of<T extends Question['t']> = Extract<Question, { t: T }>
type Part<T extends Question['t']> = { q: Of<T>; verdict: Verdict; answer: (ok: boolean) => void }

const LISTEN_ID = 'question'
const SHOWCASE_ID = 'answer'
const question = (clip: number[][], step?: number, wait?: number) => player.play(script(LISTEN_ID, { clip, step, voice: 'piano' }, 'piano', false), wait)

/** Só a onda do que toca: ajuda a ouvir sem entregar a resposta. */
function ListenPanel({ clip, step }: { clip: number[][]; step?: number }) {
  const on = usePlayingId(LISTEN_ID) !== null
  const moves = useMotion()
  // A pergunta de ouvido já chega tocando, se a pessoa já clicou em algo antes.
  useEffect(() => {
    if (engine.ctx?.state === 'running') question(clip, step, 0.45)
  }, [clip, step])
  return (
    <button type="button" className={`ear-panel ${on ? 'on' : ''}`} onClick={() => (on ? player.stop() : question(clip, step))}>
      <Canvas label="" className="live-wave" wake={on} draw={({ g, w, h, color }) => {
        const a = analyser()
        g.lineWidth = 3
        g.strokeStyle = color('sulfur')
        if (!on || !a || !moves) {
          g.globalAlpha = 0.5
          trace(g, w, h / 2, h * 0.12, (x) => Math.sin(x * Math.PI * 12) * Math.sin(x * Math.PI))
          return false
        }
        const s = new Float32Array(1400)
        a.getFloatTimeDomainData(s)
        trace(g, w, h / 2, h * 1.5, (x) => Math.max(-0.31, Math.min(0.31, s[Math.floor(x * 1399)])))
        return true
      }} />
      <span><Glyph name={on ? 'stop' : 'sound'} size={26} /> {on ? 'Escute' : 'Ouvir de novo'}</span>
    </button>
  )
}

function Choice({ q, verdict, answer }: Part<'choice'>) {
  const [picked, setPicked] = useState(-1)
  const choose = (i: number) => {
    if (verdict || !(i in q.options)) return
    setPicked(i)
    answer(i === q.answer)
  }
  const key = useLatest((e: KeyboardEvent) => {
    if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-9]$/.test(e.key)) choose(Number(e.key) - 1)
  })
  useEffect(() => {
    const f = (e: KeyboardEvent) => key.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [key])
  return (
    <>
      {q.listen && !verdict && <ListenPanel clip={q.listen} step={q.step} />}
      <div className="options">
        {q.options.map((o, i) => (
          <button key={o} disabled={!!verdict} className={!verdict ? '' : i === q.answer ? 'right' : i === picked ? 'wrong' : ''} onClick={() => choose(i)}><kbd aria-hidden>{i + 1}</kbd>{o}</button>
        ))}
      </div>
    </>
  )
}

/** Teclas: na ordem confere uma a uma; fora de ordem, confere o conjunto ao completar. */
function KeyboardAnswer({ q, verdict, answer }: Part<'keyboard'>) {
  const [got, setGot] = useState<number[]>([])
  const [slip, setSlip] = useState<number | null>(null)
  const showing = usePlayingId(SHOWCASE_ID)
  const press = (p: number) => {
    if (verdict) return
    if (q.order) {
      if (p !== q.target[got.length]) {
        // Repetir a tecla que acabou de acertar não é erro.
        if (got.length && p === got[got.length - 1]) return
        setSlip(p)
        return answer(false)
      }
      const next = [...got, p]
      setGot(next)
      if (next.length === q.target.length) answer(true)
      return
    }
    const next = got.includes(p) ? got.filter((x) => x !== p) : [...got, p]
    setGot(next)
    if (next.length === q.target.length) answer(next.every((x) => q.target.includes(x)))
  }
  const marks: Partial<Record<number, Mark>> = {}
  q.given?.forEach((p) => (marks[p] = 'given'))
  got.forEach((p) => (marks[p] = verdict ? (q.target.includes(p) ? 'right' : 'wrong') : 'sel'))
  if (verdict) q.target.forEach((p) => (marks[p] = 'right'))
  if (slip !== null) marks[slip] = 'wrong'
  return (
    <>
      {q.listen && !verdict && <ListenPanel clip={q.listen} />}
      <Piano marks={marks} lit={showing?.notes} label="Teclado de resposta" onKey={press} />
      {q.target.length > 1 && <p className="slots" aria-live="polite" aria-label={`${got.length} de ${q.target.length} notas`}>{q.target.map((_, i) => <b key={i} className={got[i] !== undefined ? 'on' : ''}>{got[i] !== undefined ? SHARPS[got[i]] : ''}</b>)}</p>}
    </>
  )
}

function ClockAnswer({ q, verdict, answer }: Part<'clock'>) {
  const [got, setGot] = useState<number[]>([])
  const showing = usePlayingId(SHOWCASE_ID)
  const need = q.target.length
  const pick = (p: number) => {
    if (verdict) return
    const next = got.includes(p) ? got.filter((x) => x !== p) : [...got, p]
    setGot(next)
    if (next.length === need) answer(next.every((x) => q.target.includes(x)))
  }
  const marks: Partial<Record<number, Mark>> = {}
  q.given?.forEach((p) => (marks[p] = 'given'))
  got.forEach((p) => (marks[p] = verdict ? (q.target.includes(p) ? 'right' : 'wrong') : 'sel'))
  if (verdict) q.target.forEach((p) => (marks[p] = 'right'))
  const path = [...(verdict ? q.target : got)].sort((a, b) => a - b)
  return (
    <>
      <Clock marks={marks} path={path.length > 2 ? path : []} draw={!!verdict} lit={showing?.notes.length === 1 ? showing.notes : []} label="Relógio de doze notas" onPick={pick} />
      {need > 1 && <p className="muted" aria-live="polite">{got.length} de {need} notas</p>}
    </>
  )
}

function NumberAnswer({ q, verdict, answer }: Part<'number'>) {
  const [v, setV] = useState('')
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => box.current?.focus({ preventScroll: true }), [])
  return (
    <form className={`number ${verdict ?? ''}`} onSubmit={(e) => { e.preventDefault(); if (v.trim() && !verdict) answer(Number(v.replace(/[\s.]/g, '').replace(',', '.')) === q.answer) }}>
      <label><span className="sr">Resposta</span><input ref={box} inputMode="numeric" autoComplete="off" value={v} readOnly={!!verdict} onChange={(e) => setV(e.target.value.replace(/[^\d.,\s]/g, ''))} /></label>
      {q.suffix && <span>{q.suffix}</span>}
      {!verdict && <button className="btn" disabled={!v.trim()}>Conferir</button>}
      {verdict === 'wrong' && <strong className="was">É {q.answer.toLocaleString('pt-BR')}</strong>}
    </form>
  )
}

function BuildAnswer({ q, verdict, answer }: Part<'build'>) {
  const [used, setUsed] = useState<number[]>([])
  const showing = usePlayingId(SHOWCASE_ID)
  // Uma peça por som: enquanto a resposta toca, a peça da vez acende.
  const lightUp = q.showcase?.clip.length === q.answer.length ? showing?.i : undefined
  const add = (i: number) => {
    const next = [...used, i]
    setUsed(next)
    if (next.length < q.answer.length) return effect.fit(used.length)
    answer(next.every((k, n) => q.pieces[k] === q.answer[n]))
  }
  const shown = verdict === 'wrong' ? q.answer : used.map((i) => q.pieces[i])
  return (
    <div className="build">
      <ol className={verdict ?? ''} aria-label="Sua sequência">
        {q.answer.map((_, n) => (
          <li key={n}>{shown[n] !== undefined && <button type="button" className={lightUp === n ? 'on' : ''} disabled={!!verdict} onClick={() => setUsed(used.filter((__, k) => k !== n))} aria-label={`Tirar ${shown[n]}`}>{shown[n]}</button>}</li>
        ))}
      </ol>
      {!verdict && <div className="pieces">{q.pieces.map((p, i) => <button key={i} type="button" className="pill" disabled={used.includes(i)} onClick={() => add(i)}>{p}</button>)}</div>}
    </div>
  )
}

const BEAT = 0.5
/** O compasso montado, com o pulso por baixo. */
const barScript = (values: number[], target: number) => {
  let t = 0
  const sounds: Sound[] = Array.from({ length: Math.ceil(target) }, (_, i) => ({ at: i * BEAT, play: (at) => engine.click(at, i === 0) }))
  const base = script(SHOWCASE_ID, { clip: values.flatMap((f) => [[57], ...Array.from({ length: Math.round(f * 4) - 1 }, () => [])]), step: BEAT / 4, voice: 'crunch' }, 'crunch', false)
  return { ...base, sounds: [...base.sounds, ...sounds], cues: values.map((f) => { const at = t * BEAT; t += f; return { at, notes: [] } }) }
}
function BarAnswer({ q, verdict, answer }: Part<'bar'>) {
  const [mine, setMine] = useState<number[]>([])
  const showing = usePlayingId(SHOWCASE_ID)
  const needle = useRef<HTMLSpanElement>(null)
  const all = [...q.filled, ...mine]
  const sum = all.reduce((a, b) => a + b, 0)
  useFrames(!!showing, () => {
    const p = player.position()
    if (needle.current && p !== null) needle.current.style.transform = `translateX(${Math.min(1, Math.max(0, p / (Math.max(sum, q.target) * BEAT))) * 100}%)`
  })
  const add = (t: number) => {
    const next = [...mine, t]
    setMine(next)
    const s = sum + t
    if (s < q.target) return effect.fit(next.length)
    answer(s === q.target)
    // O que a pessoa montou, mesmo passando da conta: dá para ouvir a sobra.
    setTimeout(() => alive.current && player.play(barScript([...q.filled, ...next], q.target)), 650)
  }
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => void (alive.current = false)
  }, [])
  return (
    <div className="bar-fill">
      <div className={`bar-box ${verdict ?? ''}`} role="img" aria-label={`${sum} de ${q.target} tempos`}>
        {all.map((t, i) => <span key={i} className={`${i < q.filled.length ? 'given' : 'fresh'} ${showing?.i === i ? 'on' : ''}`} style={{ flexGrow: t }}><NoteValue beats={t} /></span>)}
        {sum < q.target && <span className="empty" style={{ flexGrow: q.target - sum }} />}
        {showing && <span ref={needle} className="needle" />}
      </div>
      {!verdict && (
        <div className="pieces">
          {NOTE_VALUES.slice(1).map((f) => <button key={f.name} type="button" className="pill figure" onClick={() => add(f.beats)}><NoteValue beats={f.beats} size={34} /> {f.name}</button>)}
          {mine.length > 0 && <button type="button" className="link" onClick={() => setMine(mine.slice(0, -1))}>Tirar a última</button>}
        </div>
      )}
      {verdict && <PlayButton id={SHOWCASE_ID} act={() => (showing ? player.stop() : player.play(barScript(all, q.target)))}>Ouvir o compasso</PlayButton>}
    </div>
  )
}

/** O som que explica a resposta. Teclas e relógio tocam o próprio alvo; pergunta de ouvido repete o que tocou. */
export function showcaseOf(q: Question): Showcase | null {
  if (q.showcase) return q.showcase
  if ('listen' in q && q.listen) return { clip: q.listen, step: 'step' in q ? q.step : undefined, voice: 'piano' }
  if (q.t !== 'keyboard' && q.t !== 'clock') return null
  if (q.t === 'keyboard' && q.order) {
    let m = 59
    return { clip: q.target.map((p) => [(m = m + 1 + ((((p - m - 1) % 12) + 12) % 12))]), step: 0.3, voice: 'piano' }
  }
  if (q.target.length === 1) return { clip: [...(q.given ?? []).map((p) => [60 + p]), [60 + q.target[0]]], step: 0.5, voice: 'piano' }
  const c = [...q.target].sort((a, b) => a - b).map((p) => 60 + p)
  return { clip: c.length > 4 ? c.map((m) => [m]) : [...c.map((m) => [m]), c], step: 0.36, voice: 'piano' }
}

/** Depois da resposta: o desenho do que tocou, aceso junto com o som. */
function Reveal({ m, spelling }: { m: Showcase; spelling: string[] }) {
  const playing = usePlayingId(SHOWCASE_ID)
  return <Melody clip={m.clip} i={playing?.i ?? -1} names={m.names} spelling={spelling} label="Desenho do que tocou" />
}

/** Uma pergunta de qualquer tipo, com correção na hora e o porquê. */
export function Exercise({ q, onAnswer, onNext, last, inARow }: { q: Question; onAnswer: (ok: boolean) => void; onNext: (ok: boolean, ms: number) => void; last: boolean; inARow: number }) {
  const [verdict, setVerdict] = useState<Verdict>(null)
  const next = useRef<HTMLButtonElement>(null)
  const [t0] = useState(visibleTime)
  const took = useRef(0)
  const answer = (ok: boolean) => {
    took.current = visibleTime() - t0
    setVerdict(ok ? 'right' : 'wrong')
    onAnswer(ok)
    player.stop()
    if (ok) effect.hit(inARow + 1)
    else effect.error()
  }
  useEffect(() => {
    if (verdict) next.current?.focus({ preventScroll: true })
  }, [verdict])
  // Sair da pergunta cala o que ela tocava.
  useEffect(() => player.stop, [])
  const body = useMemo(() => {
    const common = { verdict, answer }
    switch (q.t) {
      case 'choice': return <Choice q={q} {...common} />
      case 'keyboard': return <KeyboardAnswer q={q} {...common} />
      case 'clock': return <ClockAnswer q={q} {...common} />
      case 'number': return <NumberAnswer q={q} {...common} />
      case 'build': return <BuildAnswer q={q} {...common} />
      case 'bar': return <BarAnswer q={q} {...common} />
    }
  }, [q, verdict]) // eslint-disable-line react-hooks/exhaustive-deps
  const m = useMemo(() => showcaseOf(q), [q])
  const play = (wait?: number) => m && player.play(script(SHOWCASE_ID, m, 'clean', false), wait)
  // A explicação soa logo depois da reação, sem atropelar.
  useEffect(() => {
    if (verdict) play(0.6)
  }, [verdict]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`exercise ${verdict ?? ''} ${q.t}`}>
      <h2>{q.question}</h2>
      {body}
      <div className={`why ${verdict ?? ''}`} role="status">
        {verdict && (
          <>
            <p><strong>{verdict === 'wrong' ? 'Não foi dessa vez.' : inARow >= 3 ? `${inARow} seguidas.` : 'Isso.'}</strong> <MathText>{q.explain}</MathText></p>
            {m && q.t !== 'keyboard' && q.t !== 'clock' && <Reveal m={m} spelling={q.explain.match(/[A-G][♯♭]*/g) ?? []} />}
            <div className="row center">
              {m && <PlayButton id={SHOWCASE_ID} act={() => (player.state?.id === SHOWCASE_ID ? player.stop() : play())}>Ouvir</PlayButton>}
              <button ref={next} className="btn" onClick={() => onNext(verdict === 'right', took.current)}>{last ? 'Ver resultado' : 'Próxima'}</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
