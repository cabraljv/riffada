import { useEffect, useMemo, useRef, useState } from 'react'
import { oQueSoou } from '../audio/afinador'
import { NoteEar } from '../audio/detect'
import { engine } from '../audio/engine'
import { chaveDoPasso, lessonById, nextLessonAfter, stageOf } from '../data/curriculum'
import type { Lesson, Spot, Step } from '../data/types'
import { posicaoProvavel } from '../music/braco'
import { noteName, stringNumber, TUNING } from '../music/theory'
import { log } from '../log/log'
import { tempoVisivel } from '../log/tempo'
import { go, href } from '../router'
import { useStore, type Reward } from '../state/store'
import { ChangeDrill } from '../ui/ChangeDrill'
import { ChordStep } from '../ui/ChordStep'
import { Dedos } from '../ui/Dedos'
import { Glyph } from '../ui/Glyph'
import { Guitar3D, type GuitarHandle } from '../ui/Guitar3D'
import { Hand } from '../ui/Hand'
import { usePracticeClock } from '../ui/hooks'
import { stepView } from '../ui/lesson-view'
import { Patch, Picks } from '../ui/Patch'
import { Player } from '../ui/Player'
import { Acerto, useAcerto } from '../ui/Acerto'
import { InputButton } from '../ui/InputPicker'
import { useEscuta, useOuvir } from '../ui/treino/rodada'
import { Tuner } from '../ui/Tuner'

type Done = (score?: number) => void

const PARTS: { spot: Spot; nome: string; texto: string }[] = [
  { spot: 'inteira', nome: 'Guitarra', texto: 'Esta é a sua. Arraste para girar e passe o dedo nas cordas para ouvir. Toque em cada parte abaixo.' },
  { spot: 'cabeca', nome: 'Mão e tarraxas', texto: 'Cada tarraxa estica ou solta uma corda. É aqui que se afina.' },
  { spot: 'braco', nome: 'Braço e trastes', texto: 'As barrinhas de metal são os trastes. O espaço entre elas é a casa. Apertar uma casa mais perto do corpo deixa a nota mais aguda.' },
  { spot: 'captadores', nome: 'Captadores', texto: 'São ímãs que transformam a vibração da corda em sinal elétrico. Perto do braço soa cheio, perto da ponte soa cortante.' },
  { spot: 'ponte', nome: 'Ponte', texto: 'Segura as cordas no corpo. Apoiar a palma da mão aqui faz o som abafado do metal.' },
  { spot: 'botoes', nome: 'Botões', texto: 'Volume e tom. Comece com os dois no máximo. A chave ao lado escolhe o captador.' },
]

function Read({ step, onDone }: { step: Extract<Step, { t: 'ler' }>; onDone: Done }) {
  const v = useMemo(() => stepView(step), [step])
  return (
    <div className="lesson-split">
      <div className="lesson-stage"><Guitar3D marks={v.marks} frets={v.frets} spot={v.spot} guides={v.spot === 'mao' || v.spot === 'braco' || v.spot === 'olhos'} views label={step.titulo} /></div>
      <div className="lesson-side">
        <h2>{step.titulo}</h2>
        {step.texto.map((t) => <p key={t}>{t}</p>)}
        {step.dica && <p className="tip">{step.dica}</p>}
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
      <div className="lesson-stage"><Guitar3D spot={p.spot} guides={p.spot === 'braco'} label={p.nome} /></div>
      <div className="lesson-side">
        <h2>{p.nome}</h2>
        <p aria-live="polite">{p.texto}</p>
        <div className="parts">
          {PARTS.map((x, k) => <button key={x.nome} aria-pressed={k === i} onClick={() => setI(k)}>{x.nome}</button>)}
        </div>
        {i < PARTS.length - 1 ? <button className="btn" onClick={() => setI(i + 1)}>Próxima parte</button> : <button className="btn" onClick={() => onDone()}>Continuar</button>}
      </div>
    </div>
  )
}

function Quiz({ step, onDone }: { step: Extract<Step, { t: 'quiz' }>; onDone: Done }) {
  const [picked, setPicked] = useState<number | null>(null)
  const v = useMemo(() => stepView(step), [step])
  const right = picked === step.certa
  return (
    <div className="lesson-split">
      <div className="lesson-stage"><Guitar3D marks={v.marks} frets={v.frets} spot={v.spot} guides={v.marks.notes.length > 0} views label="Guitarra" /></div>
      <div className="lesson-side">
        <h2>{step.pergunta}</h2>
        <div className="options">
          {step.opcoes.map((o, i) => (
            <button key={o} disabled={picked !== null} className={picked === null ? '' : i === step.certa ? 'right' : i === picked ? 'wrong' : ''}
              onClick={() => { setPicked(i); if (i === step.certa) engine.jingle('acerto') }}>
              {o}
            </button>
          ))}
        </div>
        {picked !== null && (
          <>
            <p role="status"><strong>{right ? 'Isso.' : 'Não é essa.'}</strong> {step.explica}</p>
            <button className="btn" onClick={() => onDone(right ? 1 : 0.5)}>Continuar</button>
          </>
        )}
      </div>
    </div>
  )
}

/** Diz onde a nota errada fica no braço, para a pessoa entender o que o dedo fez. */
function ondeFoi(midi: number, alvo: { string: number; fret: number }): string {
  const nota = noteName(midi)
  const procure = `Procure a ${stringNumber(alvo.string)}ª corda, casa ${alvo.fret}.`
  // O detector acerta a nota, mas às vezes troca a oitava: compara só o nome.
  const igual = (m: number) => (((midi - m) % 12) + 12) % 12
  const solta = TUNING.findIndex((m, i) => i !== alvo.string && !igual(m))
  const casa = igual(TUNING[alvo.string])
  if (casa === alvo.fret) return `É ${nota}, mas em outra corda${solta >= 0 ? `: a ${stringNumber(solta)}ª solta` : ''}. ${procure}`
  if (solta >= 0) return `Ouvi ${nota}, a nota da ${stringNumber(solta)}ª corda solta. ${procure}`
  return `Ouvi ${nota}. Na ${stringNumber(alvo.string)}ª corda, ela é ${casa ? `a casa ${casa}` : 'a corda solta'}. ${procure}`
}

function Find({ step, onDone }: { step: Extract<Step, { t: 'ache' }>; onDone: Done }) {
  const [i, setI] = useState(0)
  const [miss, setMiss] = useState(0)
  const [msg, setMsg] = useState('')
  const target = step.alvos[i]
  const over = i >= step.alvos.length
  const marks = useMemo(() => ({ notes: target ? [{ ...target, finger: Math.min(4, target.fret) }] : [] }), [target])
  const { festa, acertou } = useAcerto()
  const guitar = useRef<GuitarHandle>(null)
  const achou = () => {
    guitar.current?.strum([target])
    calado.current = Math.max(calado.current, acertou(noteName(TUNING[target.string] + target.fret)))
    setMsg('Achou.')
    setI(i + 1)
  }
  const [ouvir] = useOuvir()
  const cabo = useStore((s) => s.cabo)
  const [ear] = useState(() => new NoteEar())
  /** Pelo microfone, a corda tocada na tela soaria como a guitarra da pessoa. */
  const calado = useRef(0)
  const [surdo, setSurdo] = useState('')
  const ouvindo = useEscuta(ouvir && !over && !surdo, (f) => {
    if (over || f.at < calado.current) return
    const midi = TUNING[target.string] + target.fret
    const r = ear.feed(f, midi)
    if (!r) return
    const som = oQueSoou(f, r.midi)
    // O nome da nota não basta: a 3ª solta também é G, e aqui a lição é justamente achar a corda.
    if (som.exata ? som.midi === midi : r.ok) achou()
    else {
      if (!som.exata && (som.midi - midi) % 12 === 0) return
      setMsg(ondeFoi(som.midi, target))
      const onde = posicaoProvavel(som.midi, target, som.exata) ?? posicaoProvavel(som.midi, target)
      if (onde) guitar.current?.erra(onde.string, onde.fret)
    }
  }, setSurdo)
  const tap = (string: number, fret: number) => {
    if (over) return
    if (!cabo) calado.current = engine.now + 1.5
    if (string === target.string && fret === target.fret) achou()
    else {
      setMiss(miss + 1)
      guitar.current?.erra(string, fret)
      setMsg(`Você tocou a ${stringNumber(string)}ª corda, ${fret === 0 ? 'solta' : `casa ${fret}`}. Lembre: a 6ª é a de baixo, mais grossa.`)
    }
  }
  return (
    <div className="lesson-split">
      <div className="lesson-stage"><Guitar3D ref={guitar} marks={marks} frets={[1, 4]} corda={target?.string} hold onTap={tap} label="Toque no braço para responder" /><Acerto festa={festa} /></div>
      <div className="lesson-side">
        <h2>{over ? 'Você já lê o mapa' : `Toque a ${stringNumber(target.string)}ª corda, casa ${target.fret}`}</h2>
        {!over && <Dedos marks={marks} />}
        <p aria-live="polite">{over ? (miss === 0 ? 'Todas de primeira.' : `Com ${miss} ${miss === 1 ? 'erro' : 'erros'} no caminho.`) : msg || (ouvindo ? 'Toque na sua guitarra ou direto na guitarra 3D.' : 'Toque direto na guitarra 3D.')}</p>
        <div className="string-check">{step.alvos.map((_, k) => <span key={k} className={k < i ? 'ok' : k === i ? 'now' : ''}>{k < i ? <Glyph name="certo" size={18} /> : k + 1}</span>)}</div>
        {!over && ouvir && <InputButton listening={ouvindo} trocavel />}
        {surdo && <p className="error" role="alert">{surdo}</p>}
        {over && <button className="btn" onClick={() => onDone(Math.max(0.4, 1 - miss * 0.12))}>Continuar</button>}
      </div>
    </div>
  )
}

function StepBody({ step, onDone }: { step: Step; onDone: Done }) {
  switch (step.t) {
    case 'ler': return <Read step={step} onDone={onDone} />
    case 'partes': return <Parts onDone={onDone} />
    case 'quiz': return <Quiz step={step} onDone={onDone} />
    case 'ache': return <Find step={step} onDone={onDone} />
    case 'acorde': return <ChordStep chord={step.acorde} tips={step.dicas} onDone={onDone} />
    case 'troca': return <ChangeDrill pair={step.acordes} seconds={step.segundos} goal={step.meta} tip={step.dica} onDone={onDone} />
    case 'mao':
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
    case 'afinar':
      return (
        <Tuner pular={{ texto: 'Pular', faz: () => onDone() }} fim={{ texto: 'Continuar', faz: () => onDone() }} />
      )
    case 'tocar':
      return (
        <div className="lesson-play">
          <header><h2>{step.titulo}</h2><p>{step.texto}</p></header>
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
      <Patch icon={lesson.icon} shape={lesson.patch} color={stage.cor} state="feita" size={220} sewing />
      <h1>{lesson.show ? 'O público pediu bis' : 'Patch costurado'}</h1>
      <Picks n={reward.palhetas} size={40} />
      <p className="finish-fans">Mais {reward.fas} fãs{lesson.ensina ? ` e ${lesson.ensina.length > 1 ? 'os acordes' : 'o acorde'} ${lesson.ensina.join(', ')} no repertório` : ''}.</p>
      <div className="row">
        <a className="btn btn-line" href={href('')}>Ver a turnê</a>
        {next && <a className="btn" href={href('licao', next.id)}>Próxima: {next.titulo}</a>}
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
  const t0 = useRef(tempoVisivel())
  const at = useRef(0)
  useEffect(() => {
    if (!lesson) return
    log.ev({ tipo: 'licao', id, etapa: 'comecou' })
    return () => {
      // O passo em que a pessoa estava ao sair, não o de quando a lição abriu.
      // oxlint-disable-next-line react-hooks/exhaustive-deps
      if (at.current < lesson.steps.length) log.ev({ tipo: 'licao', id, etapa: 'saiu', passo: at.current, chave: chaveDoPasso(lesson.steps[at.current]), ms: tempoVisivel() - t0.current })
      log.contexto({})
    }
  }, [id, lesson])
  useEffect(() => {
    if (lesson) log.contexto({ licao: id, passo: i, chave: lesson.steps[i] ? chaveDoPasso(lesson.steps[i]) : '' })
    at.current = i
  }, [id, i, lesson])
  if (!lesson) return <div className="lesson-single"><h2>Essa lição não existe</h2><a className="btn" href={href('')}>Voltar para a turnê</a></div>
  if (reward) return <Finish lesson={lesson} reward={reward} />
  const done: Done = (score) => {
    engine.silence()
    if (score !== undefined) scores.current.push(score)
    log.ev({ tipo: 'licao', id, etapa: 'passo', passo: i, chave: chaveDoPasso(lesson.steps[i]), nota: score })
    if (i + 1 < lesson.steps.length) return setI(i + 1)
    const s = scores.current
    at.current = lesson.steps.length
    log.ev({ tipo: 'licao', id, etapa: 'terminou', nota: s.length ? s.reduce((a, b) => a + b, 0) / s.length : 1, ms: tempoVisivel() - t0.current })
    setReward(finish(id, s.length ? s.reduce((a, b) => a + b, 0) / s.length : 1))
    engine.jingle('vitoria')
  }
  return (
    <div className="lesson">
      <h1 className="sr">{lesson.titulo}</h1>
      <header className="lesson-bar">
        <button className="round" onClick={() => (i > 0 ? setI(i - 1) : go(''))} aria-label={i > 0 ? 'Passo anterior' : 'Voltar para a turnê'}><Glyph name="voltar" /></button>
        <div className="stitches" role="progressbar" aria-valuemin={0} aria-valuemax={lesson.steps.length} aria-valuenow={i} aria-label={`Passo ${i + 1} de ${lesson.steps.length}`}>
          {lesson.steps.map((_, k) => <i key={k} className={k < i ? 'on' : k === i ? 'now' : ''} />)}
        </div>
        <button className="round" onClick={() => go('')} aria-label="Sair da lição"><Glyph name="fechar" /></button>
      </header>
      <StepBody key={`${id}-${i}`} step={lesson.steps[i]} onDone={done} />
    </div>
  )
}
