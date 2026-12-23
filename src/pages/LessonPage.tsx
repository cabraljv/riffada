import { useEffect, useMemo, useRef, useState } from 'react'
import { StringEar } from '../audio/string-ear'
import { engine } from '../audio/engine'
import { stepKey, lessonById, nextLessonAfter, stageOf } from '../data/curriculum'
import type { Lesson, Spot, Step } from '../data/types'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { noteName, stringNumber, TUNING } from '../music/theory'
import { log } from '../log/log'
import { visibleTime } from '../log/visible-time'
import { go, href } from '../router'
import { useStore } from '../state/store'
import { ChangeDrill } from '../ui/ChangeDrill'
import { ChordStep } from '../ui/ChordStep'
import * as content from '../ui/content'
import { FingerList } from '../ui/FingerList'
import { Glyph } from '../ui/Glyph'
import { Guitar3D, type GuitarHandle } from '../ui/Guitar3D'
import { Hand } from '../ui/Hand'
import { usePracticeClock } from '../ui/hooks'
import { stepView } from '../ui/lesson-view'
import { Patch, Picks } from '../ui/Patch'
import { Player } from '../ui/Player'
import { HitParty, useHitParty } from '../ui/HitParty'
import { InputButton } from '../ui/InputPicker'
import { useListen, useListenPref } from '../ui/useListen'
import { Tuner } from '../ui/Tuner'
import type { Reward } from '../rules/earnings'

type Done = (score?: number) => void

const PARTS = ['whole', 'head', 'neck', 'pickups', 'bridge', 'knobs'] as const satisfies Spot[]

function Read({ lesson, step, onDone }: { lesson: string; step: Extract<Step, { t: 'read' }>; onDone: Done }) {
  const x = content.step(lesson, step)
  const v = useMemo(() => stepView(step), [step])
  return (
    <div className="lesson-split">
      <div className="lesson-stage"><Guitar3D marks={v.marks} frets={v.frets} spot={v.spot} guides={v.spot === 'hand' || v.spot === 'neck' || v.spot === 'eyes'} views label={x.title} /></div>
      <div className="lesson-side">
        <h2>{x.title}</h2>
        {x.text.map((p) => <p key={p}>{p}</p>)}
        {x.tip && <p className="tip">{x.tip}</p>}
        <button className="btn" onClick={() => onDone()}>{t.common.continue}</button>
      </div>
    </div>
  )
}

function Parts({ onDone }: { onDone: Done }) {
  const [i, setI] = useState(0)
  const spot = PARTS[i]
  const p = t.lesson.parts[spot]
  return (
    <div className="lesson-split">
      <div className="lesson-stage"><Guitar3D spot={spot} guides={spot === 'neck'} label={p.name} /></div>
      <div className="lesson-side">
        <h2>{p.name}</h2>
        <p aria-live="polite">{p.text}</p>
        <div className="parts">
          {PARTS.map((s, k) => <button key={s} aria-pressed={k === i} onClick={() => setI(k)}>{t.lesson.parts[s].name}</button>)}
        </div>
        {i < PARTS.length - 1 ? <button className="btn" onClick={() => setI(i + 1)}>{t.lesson.nextPart}</button> : <button className="btn" onClick={() => onDone()}>{t.common.continue}</button>}
      </div>
    </div>
  )
}

function Quiz({ lesson, step, onDone }: { lesson: string; step: Extract<Step, { t: 'quiz' }>; onDone: Done }) {
  const x = content.step(lesson, step)
  const [picked, setPicked] = useState<number | null>(null)
  const v = useMemo(() => stepView(step), [step])
  const right = picked === step.answer
  return (
    <div className="lesson-split">
      <div className="lesson-stage"><Guitar3D marks={v.marks} frets={v.frets} spot={v.spot} guides={v.marks.notes.length > 0} views label={t.lesson.parts.whole.name} /></div>
      <div className="lesson-side">
        <h2>{x.question}</h2>
        <div className="options">
          {x.options.map((o, i) => (
            <button key={o} disabled={picked !== null} className={picked === null ? '' : i === step.answer ? 'right' : i === picked ? 'wrong' : ''}
              onClick={() => { setPicked(i); if (i === step.answer) engine.jingle('hit') }}>
              {o}
            </button>
          ))}
        </div>
        {picked !== null && (
          <>
            <p role="status"><strong>{right ? t.lesson.quiz.right : t.lesson.quiz.wrong}</strong> {x.explain}</p>
            <button className="btn" onClick={() => onDone(right ? 1 : 0.5)}>{t.common.continue}</button>
          </>
        )}
      </div>
    </div>
  )
}

/** Says where the wrong note sits on the neck, so the person understands what the finger did. */
function whereWasIt(midi: number, target: { string: number; fret: number }): string {
  const x = t.lesson.find
  const note = noteName(midi)
  const string = stringNumber(target.string)
  // The detector gets the note right but sometimes swaps the octave: compare only the name.
  const above = (m: number) => (((midi - m) % 12) + 12) % 12
  const openString = TUNING.findIndex((m, i) => i !== target.string && !above(m))
  const fret = above(TUNING[target.string])
  const what = fret === target.fret ? x.otherString(note, openString >= 0 ? stringNumber(openString) : null)
    : openString >= 0 ? x.heardOpen(note, stringNumber(openString))
    : x.heardFret(note, string, fret)
  return `${what} ${x.lookFor(string, target.fret)}`
}

function Find({ step, onDone }: { step: Extract<Step, { t: 'find' }>; onDone: Done }) {
  const x = t.lesson.find
  const [i, setI] = useState(0)
  const [miss, setMiss] = useState(0)
  const [msg, setMsg] = useState('')
  const target = step.targets[i]
  const over = i >= step.targets.length
  const marks = useMemo(() => ({ notes: target ? [{ ...target, finger: Math.min(4, target.fret) }] : [] }), [target])
  const { party, hit } = useHitParty()
  const guitar = useRef<GuitarHandle>(null)
  const found = () => {
    guitar.current?.strum([target])
    mutedUntil.current = Math.max(mutedUntil.current, hit(noteName(TUNING[target.string] + target.fret)))
    setMsg(x.found)
    setI(i + 1)
  }
  const [listen] = useListenPref()
  const cable = useStore((s) => s.cable)
  const [ear] = useState(() => new StringEar())
  /** With the microphone, a string played on the screen would sound like the person's guitar. */
  const mutedUntil = useRef(0)
  const [deaf, setDeaf] = useState('')
  const listening = useListen(listen && !over && !deaf, (f) => {
    if (over || f.at < mutedUntil.current) return
    const r = ear.hear(f, target)
    if (!r) return
    if (r.ok) return found()
    setMsg(whereWasIt(r.midi, target))
    if (r.where) guitar.current?.markMiss(r.where.string, r.where.fret)
  }, setDeaf)
  const tap = (string: number, fret: number) => {
    if (over) return
    if (!cable) mutedUntil.current = engine.now + 1.5
    if (string === target.string && fret === target.fret) found()
    else {
      setMiss(miss + 1)
      guitar.current?.markMiss(string, fret)
      setMsg(x.tapped(stringNumber(string), fret))
    }
  }
  return (
    <div className="lesson-split">
      <div className="lesson-stage"><Guitar3D ref={guitar} marks={marks} frets={[1, 4]} string={target?.string} hold onTap={tap} label={x.label} /><HitParty party={party} /></div>
      <div className="lesson-side">
        <h2>{over ? x.over : x.title(stringNumber(target.string), target.fret)}</h2>
        {!over && <FingerList marks={marks} />}
        <p aria-live="polite">{over ? (miss === 0 ? x.noMistakes : x.mistakes(miss)) : msg || (listening ? x.onGuitar : x.onScreen)}</p>
        <div className="string-check">{step.targets.map((_, k) => <span key={k} className={k < i ? 'ok' : k === i ? 'now' : ''}>{k < i ? <Glyph name="check" size={18} /> : k + 1}</span>)}</div>
        {!over && listen && <InputButton listening={listening} switchable />}
        {deaf && <><p className="error" role="alert">{deaf}</p><button className="pill" onClick={() => setDeaf('')}>{t.common.tryAgain}</button></>}
        {over && <button className="btn" onClick={() => onDone(Math.max(0.4, 1 - miss * 0.12))}>{t.common.continue}</button>}
      </div>
    </div>
  )
}

function StepBody({ lesson, step, onDone }: { lesson: string; step: Step; onDone: Done }) {
  switch (step.t) {
    case 'read': return <Read lesson={lesson} step={step} onDone={onDone} />
    case 'parts': return <Parts onDone={onDone} />
    case 'quiz': return <Quiz lesson={lesson} step={step} onDone={onDone} />
    case 'find': return <Find step={step} onDone={onDone} />
    case 'chord': return <ChordStep chord={step.chord} tips={content.step(lesson, step).tips} onDone={onDone} />
    case 'change': return <ChangeDrill pair={step.chords} seconds={step.seconds} goal={step.goal} tip={content.step(lesson, step).tip} onDone={onDone} />
    case 'hand':
      return (
        <div className="lesson-split">
          <div className="lesson-stage lesson-stage-flat"><Hand /></div>
          <div className="lesson-side">
            <h2>{t.lesson.hand.title}</h2>
            {t.lesson.hand.text.map((p) => <p key={p}>{p}</p>)}
            <button className="btn" onClick={() => onDone()}>{t.common.continue}</button>
          </div>
        </div>
      )
    case 'tune':
      return (
        <Tuner skip={{ text: t.lesson.skip, act: () => onDone() }} finish={{ text: t.common.continue, act: () => onDone() }} />
      )
    case 'play': {
      const x = content.step(lesson, step)
      return (
        <div className="lesson-play">
          <header><h2>{x.title}</h2><p>{x.text}</p></header>
          <Player chart={step.chart} onDone={onDone} />
        </div>
      )
    }
  }
}

function Finish({ lesson, reward }: { lesson: Lesson; reward: Reward }) {
  const next = nextLessonAfter(lesson.id, useStore((s) => s.lessons))
  const stage = stageOf(lesson.id)
  const x = t.lesson.finish
  return (
    <div className="finish">
      <Patch icon={lesson.icon} shape={lesson.patch} color={stage.color} state="done" size={220} sewing />
      <h1>{lesson.show ? x.show : x.lesson}</h1>
      <Picks n={reward.picks} size={40} />
      <p className="finish-fans">{x.fans(reward.fans, (lesson.teaches ?? []).map(say.chord))}</p>
      <div className="row">
        <a className="btn btn-line" href={href('')}>{x.tour}</a>
        {next && <a className="btn" href={href('lesson', next.id)}>{x.next(content.lesson(next.id).title)}</a>}
      </div>
    </div>
  )
}

export function LessonPage({ id }: { id: string }) {
  const lesson = lessonById(id)
  const finish = useStore((s) => s.finishLesson)
  const [i, setI] = useState(0)
  const [reward, setReward] = useState<Reward | null>(null)
  const scores = useRef<number[]>([])
  usePracticeClock()
  const t0 = useRef(visibleTime())
  const at = useRef(0)
  useEffect(() => {
    if (!lesson) return
    log.add({ type: 'lesson', id, stage: 'started' })
    return () => {
      // The step the person was on when leaving, not the one when the lesson opened.
      // oxlint-disable-next-line react-hooks/exhaustive-deps
      if (at.current < lesson.steps.length) log.add({ type: 'lesson', id, stage: 'left', step: at.current, key: stepKey(lesson.steps[at.current]), ms: visibleTime() - t0.current })
      log.context({})
    }
  }, [id, lesson])
  useEffect(() => {
    if (lesson) log.context({ lesson: id, step: i, key: lesson.steps[i] ? stepKey(lesson.steps[i]) : '' })
    at.current = i
  }, [id, i, lesson])
  if (!lesson) return <div className="lesson-single"><h2>{t.lesson.missing}</h2><a className="btn" href={href('')}>{t.lesson.backToTour}</a></div>
  if (reward) return <Finish lesson={lesson} reward={reward} />
  const done: Done = (score) => {
    engine.silence()
    if (score !== undefined) scores.current.push(score)
    log.add({ type: 'lesson', id, stage: 'step', step: i, key: stepKey(lesson.steps[i]), score: score })
    if (i + 1 < lesson.steps.length) return setI(i + 1)
    const s = scores.current
    at.current = lesson.steps.length
    log.add({ type: 'lesson', id, stage: 'finished', score: s.length ? s.reduce((a, b) => a + b, 0) / s.length : 1, ms: visibleTime() - t0.current })
    setReward(finish(id, s.length ? s.reduce((a, b) => a + b, 0) / s.length : 1))
    engine.jingle('victory')
  }
  return (
    <div className="lesson">
      <h1 className="sr">{content.lesson(id).title}</h1>
      <header className="lesson-bar">
        <button className="round" onClick={() => (i > 0 ? setI(i - 1) : go(''))} aria-label={i > 0 ? t.lesson.previousStep : t.lesson.backToTour}><Glyph name="back" /></button>
        <div className="stitches" role="progressbar" aria-valuemin={0} aria-valuemax={lesson.steps.length} aria-valuenow={i} aria-label={t.lesson.progress(i + 1, lesson.steps.length)}>
          {lesson.steps.map((_, k) => <i key={k} className={k < i ? 'on' : k === i ? 'now' : ''} />)}
        </div>
        <button className="round" onClick={() => go('')} aria-label={t.lesson.leave}><Glyph name="close" /></button>
      </header>
      <StepBody key={`${id}-${i}`} lesson={id} step={lesson.steps[i]} onDone={done} />
    </div>
  )
}
