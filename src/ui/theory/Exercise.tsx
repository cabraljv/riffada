import { MathText } from './Formula'
import { useEffect, useMemo, useRef, useState } from 'react'
import { engine } from '../../audio/engine'
import { effect, analyser, player, type Sound } from '../../audio/theory-sounds'
import { NOTE_VALUES, type Showcase, type Question } from '../../data/theory'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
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

/** Only the wave of what is playing: it helps you listen without giving the answer away. */
function ListenPanel({ clip, step }: { clip: number[][]; step?: number }) {
  const on = usePlayingId(LISTEN_ID) !== null
  const moves = useMotion()
  // An ear question arrives already playing, if the person has clicked something before.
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
      <span><Glyph name={on ? 'stop' : 'sound'} size={26} /> {on ? t.theoryUi.exercise.listening : t.theoryUi.exercise.listenAgain}</span>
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
          <button key={o} disabled={!!verdict} className={!verdict ? '' : i === q.answer ? 'right' : i === picked ? 'wrong' : ''} onClick={() => choose(i)}><kbd aria-hidden>{i + 1}</kbd>{say.chord(o)}</button>
        ))}
      </div>
    </>
  )
}

/** Keys: in order, it checks them one by one; in any order, it checks the set once it is complete. */
function KeyboardAnswer({ q, verdict, answer }: Part<'keyboard'>) {
  const [got, setGot] = useState<number[]>([])
  const [slip, setSlip] = useState<number | null>(null)
  const showing = usePlayingId(SHOWCASE_ID)
  const press = (p: number) => {
    if (verdict) return
    if (q.order) {
      if (p !== q.target[got.length]) {
        // Repeating the key that was just right is not a mistake.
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
      <Piano marks={marks} lit={showing?.notes} label={t.theoryUi.exercise.keyboard} onKey={press} />
      {q.target.length > 1 && <p className="slots" aria-live="polite" aria-label={t.theoryUi.exercise.notes(got.length, q.target.length)}>{q.target.map((_, i) => <b key={i} className={got[i] !== undefined ? 'on' : ''}>{got[i] !== undefined ? SHARPS[got[i]] : ''}</b>)}</p>}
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
      <Clock marks={marks} path={path.length > 2 ? path : []} draw={!!verdict} lit={showing?.notes.length === 1 ? showing.notes : []} label={t.theoryUi.exercise.clock} onPick={pick} />
      {need > 1 && <p className="muted" aria-live="polite">{t.theoryUi.exercise.notes(got.length, need)}</p>}
    </>
  )
}

/** Reads a number typed with the marks of the language in use: "1.046,5" in Portuguese, "1,046.5" in English. */
const typed = (v: string) => Number(say.number(0.5, 1).includes(',') ? v.replace(/[\s.]/g, '').replace(',', '.') : v.replace(/[\s,]/g, ''))
function NumberAnswer({ q, verdict, answer }: Part<'number'>) {
  const x = t.theoryUi.exercise
  const [v, setV] = useState('')
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => box.current?.focus({ preventScroll: true }), [])
  return (
    <form className={`number ${verdict ?? ''}`} onSubmit={(e) => { e.preventDefault(); if (v.trim() && !verdict) answer(typed(v) === q.answer) }}>
      <label><span className="sr">{x.answer}</span><input ref={box} inputMode="numeric" autoComplete="off" value={v} readOnly={!!verdict} onChange={(e) => setV(e.target.value.replace(/[^\d.,\s]/g, ''))} /></label>
      {q.suffix && <span>{q.suffix}</span>}
      {!verdict && <button className="btn" disabled={!v.trim()}>{x.check}</button>}
      {verdict === 'wrong' && <strong className="was">{x.itWas(say.number(q.answer, 3))}</strong>}
    </form>
  )
}

function BuildAnswer({ q, verdict, answer }: Part<'build'>) {
  const x = t.theoryUi.exercise
  const [used, setUsed] = useState<number[]>([])
  const showing = usePlayingId(SHOWCASE_ID)
  // One piece per sound: while the answer plays, the current piece lights up.
  const lit = q.showcase?.clip.length === q.answer.length ? showing?.i : undefined
  const add = (i: number) => {
    const next = [...used, i]
    setUsed(next)
    if (next.length < q.answer.length) return effect.fit(used.length)
    answer(next.every((k, n) => q.pieces[k] === q.answer[n]))
  }
  const shown = verdict === 'wrong' ? q.answer : used.map((i) => q.pieces[i])
  return (
    <div className="build">
      <ol className={verdict ?? ''} aria-label={x.sequence}>
        {q.answer.map((_, n) => (
          <li key={n}>{shown[n] !== undefined && <button type="button" className={lit === n ? 'on' : ''} disabled={!!verdict} onClick={() => setUsed(used.filter((__, k) => k !== n))} aria-label={x.remove(say.chord(shown[n]))}>{say.chord(shown[n])}</button>}</li>
        ))}
      </ol>
      {!verdict && <div className="pieces">{q.pieces.map((p, i) => <button key={i} type="button" className="pill" disabled={used.includes(i)} onClick={() => add(i)}>{say.chord(p)}</button>)}</div>}
    </div>
  )
}

const BEAT = 0.5
/** The bar as it was built, with the pulse underneath. */
const barScript = (values: number[], target: number) => {
  let beat = 0
  const sounds: Sound[] = Array.from({ length: Math.ceil(target) }, (_, i) => ({ at: i * BEAT, play: (at) => engine.click(at, i === 0) }))
  const base = script(SHOWCASE_ID, { clip: values.flatMap((f) => [[57], ...Array.from({ length: Math.round(f * 4) - 1 }, () => [])]), step: BEAT / 4, voice: 'crunch' }, 'crunch', false)
  return { ...base, sounds: [...base.sounds, ...sounds], cues: values.map((f) => { const at = beat * BEAT; beat += f; return { at, notes: [] } }) }
}
function BarAnswer({ q, verdict, answer }: Part<'bar'>) {
  const x = t.theoryUi.exercise
  const [mine, setMine] = useState<number[]>([])
  const showing = usePlayingId(SHOWCASE_ID)
  const needle = useRef<HTMLSpanElement>(null)
  const all = [...q.filled, ...mine]
  const sum = all.reduce((a, b) => a + b, 0)
  useFrames(!!showing, () => {
    const p = player.position()
    if (needle.current && p !== null) needle.current.style.transform = `translateX(${Math.min(1, Math.max(0, p / (Math.max(sum, q.target) * BEAT))) * 100}%)`
  })
  const add = (beats: number) => {
    const next = [...mine, beats]
    setMine(next)
    const s = sum + beats
    if (s < q.target) return effect.fit(next.length)
    answer(s === q.target)
    // What the person built, even when it is too long: you can hear what spills over.
    setTimeout(() => alive.current && player.play(barScript([...q.filled, ...next], q.target)), 650)
  }
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => void (alive.current = false)
  }, [])
  return (
    <div className="bar-fill">
      <div className={`bar-box ${verdict ?? ''}`} role="img" aria-label={x.beats(sum, q.target)}>
        {all.map((beats, i) => <span key={i} className={`${i < q.filled.length ? 'given' : 'fresh'} ${showing?.i === i ? 'on' : ''}`} style={{ flexGrow: beats }}><NoteValue beats={beats} /></span>)}
        {sum < q.target && <span className="empty" style={{ flexGrow: q.target - sum }} />}
        {showing && <span ref={needle} className="needle" />}
      </div>
      {!verdict && (
        <div className="pieces">
          {NOTE_VALUES.slice(1).map((f) => <button key={f.id} type="button" className="pill figure" onClick={() => add(f.beats)}><NoteValue beats={f.beats} size={34} /> {t.music.noteValues[f.id].one}</button>)}
          {mine.length > 0 && <button type="button" className="link" onClick={() => setMine(mine.slice(0, -1))}>{x.removeLast}</button>}
        </div>
      )}
      {verdict && <PlayButton id={SHOWCASE_ID} act={() => (showing ? player.stop() : player.play(barScript(all, q.target)))}>{x.hearBar}</PlayButton>}
    </div>
  )
}

/** The sound that explains the answer. Keys and clock play their own target; an ear question repeats what it played. */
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

/** After the answer: the drawing of what was played, lit along with the sound. */
function Reveal({ m, spelling }: { m: Showcase; spelling: string[] }) {
  const playing = usePlayingId(SHOWCASE_ID)
  return <Melody clip={m.clip} i={playing?.i ?? -1} names={m.names} spelling={spelling} label={t.theoryUi.exercise.played} />
}

/** A question of any kind, corrected right away and with the reason why. */
export function Exercise({ q, onAnswer, onNext, last, inARow }: { q: Question; onAnswer: (ok: boolean) => void; onNext: (ok: boolean, ms: number) => void; last: boolean; inARow: number }) {
  const x = t.theoryUi.exercise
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
  // Leaving the question silences what it was playing.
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
  // The explanation sounds right after the reaction, without stepping on it.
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
            <p><strong>{verdict === 'wrong' ? x.wrong : inARow >= 3 ? x.streak(inARow) : x.right}</strong> <MathText>{q.explain}</MathText></p>
            {m && q.t !== 'keyboard' && q.t !== 'clock' && <Reveal m={m} spelling={q.explain.match(/[A-G][♯♭]*/g) ?? []} />}
            <div className="row center">
              {m && <PlayButton id={SHOWCASE_ID} act={() => (player.state?.id === SHOWCASE_ID ? player.stop() : play())}>{t.common.listen}</PlayButton>}
              <button ref={next} className="btn" onClick={() => onNext(verdict === 'right', took.current)}>{last ? x.result : x.next}</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
