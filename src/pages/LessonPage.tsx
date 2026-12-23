import { useEffect, useMemo, useRef, useState } from 'react'
import { StringEar } from '../audio/string-ear'
import { engine } from '../audio/engine'
import { stepKey, lessonById, nextLessonAfter, stageOf } from '../data/curriculum'
import type { Lesson, Spot, Step } from '../data/types'
import { noteName, stringNumber, TUNING } from '../music/theory'
import { log } from '../log/log'
import { visibleTime } from '../log/visible-time'
import { go, href } from '../router'
import { useStore } from '../state/store'
import { ChangeDrill } from '../ui/ChangeDrill'
import { ChordStep } from '../ui/ChordStep'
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

const PARTS: { spot: Spot; name: string; text: string }[] = [
  { spot: 'whole', name: 'Guitarra', text: 'Esta é a sua. Arraste para girar e passe o dedo nas cordas para ouvir. Toque em cada parte abaixo.' },
  { spot: 'head', name: 'Mão e tarraxas', text: 'Cada tarraxa estica ou solta uma corda. É aqui que se afina.' },
  { spot: 'neck', name: 'Braço e trastes', text: 'As barrinhas de metal são os trastes. O espaço entre elas é a casa. Apertar uma casa mais perto do corpo deixa a nota mais aguda.' },
  { spot: 'pickups', name: 'Captadores', text: 'São ímãs que transformam a vibração da corda em sinal elétrico. Perto do braço soa cheio, perto da ponte soa cortante.' },
  { spot: 'bridge', name: 'Ponte', text: 'Segura as cordas no corpo. Apoiar a palma da mão aqui faz o som abafado do metal.' },
  { spot: 'knobs', name: 'Botões', text: 'Volume e tom. Comece com os dois no máximo. A chave ao lado escolhe o captador.' },
]

function Read({ step, onDone }: { step: Extract<Step, { t: 'read' }>; onDone: Done }) {
  const v = useMemo(() => stepView(step), [step])
  return (
    <div className="lesson-split">
      <div className="lesson-stage"><Guitar3D marks={v.marks} frets={v.frets} spot={v.spot} guides={v.spot === 'hand' || v.spot === 'neck' || v.spot === 'eyes'} views label={step.title} /></div>
      <div className="lesson-side">
        <h2>{step.title}</h2>
        {step.text.map((t) => <p key={t}>{t}</p>)}
        {step.tip && <p className="tip">{step.tip}</p>}
        <button className="btn" onClick={() => onDone()}>Continuar</button>
      </div>
    </div>
  )
}

function Parts({ onDone }: { onDone: Done }) {
  const [i, setI] = useState(0)
  const p = PARTS[i]
  return (
    <div className="lesson-split">
      <div className="lesson-stage"><Guitar3D spot={p.spot} guides={p.spot === 'neck'} label={p.name} /></div>
      <div className="lesson-side">
        <h2>{p.name}</h2>
        <p aria-live="polite">{p.text}</p>
        <div className="parts">
          {PARTS.map((x, k) => <button key={x.name} aria-pressed={k === i} onClick={() => setI(k)}>{x.name}</button>)}
        </div>
        {i < PARTS.length - 1 ? <button className="btn" onClick={() => setI(i + 1)}>Próxima parte</button> : <button className="btn" onClick={() => onDone()}>Continuar</button>}
      </div>
    </div>
  )
}

function Quiz({ step, onDone }: { step: Extract<Step, { t: 'quiz' }>; onDone: Done }) {
  const [picked, setPicked] = useState<number | null>(null)
  const v = useMemo(() => stepView(step), [step])
  const right = picked === step.answer
  return (
    <div className="lesson-split">
      <div className="lesson-stage"><Guitar3D marks={v.marks} frets={v.frets} spot={v.spot} guides={v.marks.notes.length > 0} views label="Guitarra" /></div>
      <div className="lesson-side">
        <h2>{step.question}</h2>
        <div className="options">
          {step.options.map((o, i) => (
            <button key={o} disabled={picked !== null} className={picked === null ? '' : i === step.answer ? 'right' : i === picked ? 'wrong' : ''}
              onClick={() => { setPicked(i); if (i === step.answer) engine.jingle('hit') }}>
              {o}
            </button>
          ))}
        </div>
        {picked !== null && (
          <>
            <p role="status"><strong>{right ? 'Isso.' : 'Não é essa.'}</strong> {step.explain}</p>
            <button className="btn" onClick={() => onDone(right ? 1 : 0.5)}>Continuar</button>
          </>
        )}
      </div>
    </div>
  )
}

/** Diz onde a nota errada fica no braço, para a pessoa entender o que o dedo fez. */
function whereWasIt(midi: number, target: { string: number; fret: number }): string {
  const note = noteName(midi)
  const lookFor = `Procure a ${stringNumber(target.string)}ª corda, casa ${target.fret}.`
  // O detector acerta a nota, mas às vezes troca a oitava: compara só o nome.
  const equal = (m: number) => (((midi - m) % 12) + 12) % 12
  const openString = TUNING.findIndex((m, i) => i !== target.string && !equal(m))
  const fret = equal(TUNING[target.string])
  if (fret === target.fret) return `É ${note}, mas em outra corda${openString >= 0 ? `: a ${stringNumber(openString)}ª solta` : ''}. ${lookFor}`
  if (openString >= 0) return `Ouvi ${note}, a nota da ${stringNumber(openString)}ª corda solta. ${lookFor}`
  return `Ouvi ${note}. Na ${stringNumber(target.string)}ª corda, ela é ${fret ? `a casa ${fret}` : 'a corda solta'}. ${lookFor}`
}

function Find({ step, onDone }: { step: Extract<Step, { t: 'find' }>; onDone: Done }) {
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
    setMsg('Achou.')
    setI(i + 1)
  }
  const [listen] = useListenPref()
  const cable = useStore((s) => s.cable)
  const [ear] = useState(() => new StringEar())
  /** Pelo microfone, a corda tocada na tela soaria como a guitarra da pessoa. */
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
      setMsg(`Você tocou a ${stringNumber(string)}ª corda, ${fret === 0 ? 'solta' : `casa ${fret}`}. Lembre: a 6ª é a de baixo, mais grossa.`)
    }
  }
  return (
    <div className="lesson-split">
      <div className="lesson-stage"><Guitar3D ref={guitar} marks={marks} frets={[1, 4]} string={target?.string} hold onTap={tap} label="Toque no braço para responder" /><HitParty party={party} /></div>
      <div className="lesson-side">
        <h2>{over ? 'Você já lê o mapa' : `Toque a ${stringNumber(target.string)}ª corda, casa ${target.fret}`}</h2>
        {!over && <FingerList marks={marks} />}
        <p aria-live="polite">{over ? (miss === 0 ? 'Todas de primeira.' : `Com ${miss} ${miss === 1 ? 'erro' : 'erros'} no caminho.`) : msg || (listening ? 'Toque na sua guitarra ou direto na guitarra 3D.' : 'Toque direto na guitarra 3D.')}</p>
        <div className="string-check">{step.targets.map((_, k) => <span key={k} className={k < i ? 'ok' : k === i ? 'now' : ''}>{k < i ? <Glyph name="check" size={18} /> : k + 1}</span>)}</div>
        {!over && listen && <InputButton listening={listening} switchable />}
        {deaf && <><p className="error" role="alert">{deaf}</p><button className="pill" onClick={() => setDeaf('')}>Tentar de novo</button></>}
        {over && <button className="btn" onClick={() => onDone(Math.max(0.4, 1 - miss * 0.12))}>Continuar</button>}
      </div>
    </div>
  )
}

function StepBody({ step, onDone }: { step: Step; onDone: Done }) {
  switch (step.t) {
    case 'read': return <Read step={step} onDone={onDone} />
    case 'parts': return <Parts onDone={onDone} />
    case 'quiz': return <Quiz step={step} onDone={onDone} />
    case 'find': return <Find step={step} onDone={onDone} />
    case 'chord': return <ChordStep chord={step.chord} tips={step.tips} onDone={onDone} />
    case 'change': return <ChangeDrill pair={step.chords} seconds={step.seconds} goal={step.goal} tip={step.tip} onDone={onDone} />
    case 'hand':
      return (
        <div className="lesson-split">
          <div className="lesson-stage lesson-stage-flat"><Hand /></div>
          <div className="lesson-side">
            <h2>Cada dedo tem um número e uma cor</h2>
            <p>Indicador é 1, médio é 2, anelar é 3 e mínimo é 4. O polegar fica atrás do braço e não ganha número.</p>
            <p>As cores valem para o app inteiro: na guitarra 3D, nos diagramas e na tablatura.</p>
            <button className="btn" onClick={() => onDone()}>Continuar</button>
          </div>
        </div>
      )
    case 'tune':
      return (
        <Tuner skip={{ text: 'Pular', act: () => onDone() }} finish={{ text: 'Continuar', act: () => onDone() }} />
      )
    case 'play':
      return (
        <div className="lesson-play">
          <header><h2>{step.title}</h2><p>{step.text}</p></header>
          <Player chart={step.chart} onDone={onDone} />
        </div>
      )
  }
}

function Finish({ lesson, reward }: { lesson: Lesson; reward: Reward }) {
  const next = nextLessonAfter(lesson.id, useStore((s) => s.lessons))
  const stage = stageOf(lesson.id)
  return (
    <div className="finish">
      <Patch icon={lesson.icon} shape={lesson.patch} color={stage.color} state="done" size={220} sewing />
      <h1>{lesson.show ? 'O público pediu bis' : 'Patch costurado'}</h1>
      <Picks n={reward.picks} size={40} />
      <p className="finish-fans">Mais {reward.fans} fãs{lesson.teaches ? ` e ${lesson.teaches.length > 1 ? 'os acordes' : 'o acorde'} ${lesson.teaches.join(', ')} no repertório` : ''}.</p>
      <div className="row">
        <a className="btn btn-line" href={href('')}>Ver a turnê</a>
        {next && <a className="btn" href={href('lesson', next.id)}>Próxima: {next.title}</a>}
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
      // O passo em que a pessoa estava ao sair, não o de quando a lição abriu.
      // oxlint-disable-next-line react-hooks/exhaustive-deps
      if (at.current < lesson.steps.length) log.add({ type: 'lesson', id, stage: 'left', step: at.current, key: stepKey(lesson.steps[at.current]), ms: visibleTime() - t0.current })
      log.context({})
    }
  }, [id, lesson])
  useEffect(() => {
    if (lesson) log.context({ lesson: id, step: i, key: lesson.steps[i] ? stepKey(lesson.steps[i]) : '' })
    at.current = i
  }, [id, i, lesson])
  if (!lesson) return <div className="lesson-single"><h2>Essa lição não existe</h2><a className="btn" href={href('')}>Voltar para a turnê</a></div>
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
      <h1 className="sr">{lesson.title}</h1>
      <header className="lesson-bar">
        <button className="round" onClick={() => (i > 0 ? setI(i - 1) : go(''))} aria-label={i > 0 ? 'Passo anterior' : 'Voltar para a turnê'}><Glyph name="back" /></button>
        <div className="stitches" role="progressbar" aria-valuemin={0} aria-valuemax={lesson.steps.length} aria-valuenow={i} aria-label={`Passo ${i + 1} de ${lesson.steps.length}`}>
          {lesson.steps.map((_, k) => <i key={k} className={k < i ? 'on' : k === i ? 'now' : ''} />)}
        </div>
        <button className="round" onClick={() => go('')} aria-label="Sair da lição"><Glyph name="close" /></button>
      </header>
      <StepBody key={`${id}-${i}`} step={lesson.steps[i]} onDone={done} />
    </div>
  )
}
