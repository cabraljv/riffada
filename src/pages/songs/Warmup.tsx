import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { engine } from '../../audio/engine'
import { log } from '../../log/log'
import { semitones, type Tuning } from '../../music/tuning'
import { remaining, nextChord, TIMES, type ChordCounts } from '../../music/warmup'
import { chordNotes, withoutStrings } from '../../music/chart'
import { fingerSteps, voicingFor } from '../../music/chords'
import { spokenChord } from '../../music/theory'
import { useStore } from '../../state/store'
import { FINGER_COLORS } from '../../three/fingers'
import { ChordDiagram } from '../../ui/ChordDiagram'
import { Glyph } from '../../ui/Glyph'
import { useWakeLock } from '../../ui/hooks'
import { ChordListener } from '../../ui/ChordListener'
import { useSpaceBar } from '../../ui/practice/round'
import { useListenPref } from '../../ui/useListen'

/** Tempo para ver que valeu antes de a carta virar. */
const TURN_DELAY = 900
/** Tempo para comemorar o último acorde antes de a música abrir sozinha: as mãos estão na guitarra, não no mouse. */
const OPENING = 1500

const TimesDots = ({ n }: { n: number }) => <span className="times-dots" aria-hidden>{Array.from({ length: TIMES }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span>

function Card({ name }: { name: string }) {
  return <><strong>{name}</strong><span className="card-name">{spokenChord(name)}</span><ChordDiagram name={name} width={190} /></>
}

type Props = {
  chords: string[]
  done: ChordCounts
  onPlayed: (chord: string) => void
  onGo: () => void
  tuning: Tuning
  /** Casa do capotraste que a pessoa vai usar; 0 sem ele. */
  capo: number
  /** Versão e tom: quem achou um acorde difícil troca aqui, antes de tocar. */
  children?: ReactNode
}

/** Antes da música, uma carta por acorde. A música abre sozinha depois que cada um soou duas vezes. */
export function Warmup({ chords, done, onPlayed, onGo, tuning, capo, children }: Props) {
  const [choice, setChoice] = useState<string | null>(null)
  const [before, setBefore] = useState('')
  const [going, setGoing] = useState(false)
  const pendingChords = remaining(chords, done)
  const current = choice && chords.includes(choice) ? choice : (pendingChords[0] ?? chords[0])
  const ready = !pendingChords.length
  const notes = useMemo(() => withoutStrings(chordNotes(current), tuning), [current, tuning])
  const steps = useMemo(() => fingerSteps(voicingFor(current)!), [current])
  const shift = semitones(tuning) + capo
  const [listen] = useListenPref()
  const cable = useStore((s) => s.cable)
  const knows = useStore((s) => !!s.chords[current])
  const practiced = useStore((s) => s.practiced)
  /** Pelo microfone, o exemplo do app soaria como a pessoa tocando. */
  const mutedUntil = useRef(0)
  const turnTimer = useRef(0)
  const lastTap = useRef(-Infinity)
  const goButton = useRef<HTMLButtonElement>(null)
  useWakeLock(!ready)
  // Trocar de versão ou de tom no meio da espera pode trazer acorde novo.
  useEffect(() => () => {
    clearTimeout(turnTimer.current)
    setGoing(false)
  }, [chords])
  useEffect(() => {
    if (ready) goButton.current?.focus()
  }, [ready])

  const show = (c: string) => {
    // Quem escolhe um acorde quer tocar mais um pouco: a música espera pelo botão.
    clearTimeout(turnTimer.current)
    setGoing(false)
    setBefore('')
    setChoice(c)
  }
  const played = () => {
    const n = (done[current] ?? 0) + 1
    // Sem prender a escolha, a carta trocaria na mesma hora em que o acorde fica pronto.
    setChoice(current)
    onPlayed(current)
    if (n !== TIMES) return
    practiced(current, true)
    const next = nextChord(chords, { ...done, [current]: n }, current)
    if (!next) {
      if (cable || !listen) engine.jingle('victory')
      clearTimeout(turnTimer.current)
      setGoing(true)
      turnTimer.current = window.setTimeout(onGo, OPENING)
      return
    }
    clearTimeout(turnTimer.current)
    turnTimer.current = window.setTimeout(() => {
      setBefore(current)
      setChoice(next)
    }, TURN_DELAY)
  }
  const markPlayed = () => {
    // Toque duplo no botão não vale por duas batidas, nem depois de a carta já estar pronta para virar.
    const now = performance.now()
    if (now - lastTap.current < 400 || (done[current] ?? 0) >= TIMES) return
    lastTap.current = now
    log.add({ type: 'chord', chord: current, how: 'self-rated', ok: true, ms: 0 })
    played()
  }
  useSpaceBar(!listen && !ready, markPlayed)
  const playExample = () => {
    engine.start()
    engine.strum(notes.map((n) => ({ ...n, fret: n.fret + shift })), { stroke: 'd', dur: 2, tone: 'clean' })
    if (!cable) mutedUntil.current = engine.now + 3
  }
  const n = Math.min(TIMES, done[current] ?? 0)

  return (
    <section className="warmup">
      <header>
        <h2>{ready ? 'Acordes na mão' : 'Primeiro, os acordes'}</h2>
        <p>{going ? 'Todos soaram. A música já vai abrir.' : ready ? 'Todos soaram. Pode ir, ou toque mais algum na lista.' : `Toque cada acorde ${TIMES} vezes para abrir a música.`}</p>
      </header>
      <div className="warmup-list" role="group" aria-label="Acordes da música">
        {chords.map((c) => {
          const v = Math.min(TIMES, done[c] ?? 0)
          return <button key={c} className={v >= TIMES ? 'already-done' : ''} aria-current={c === current || undefined} aria-label={`${spokenChord(c)}, ${v} de ${TIMES}`} onClick={() => show(c)}><strong>{c}</strong><TimesDots n={v} /></button>
        })}
      </div>
      <div className="warmup-body">
        <div className="table">
          {pendingChords.length > 1 && <div className="card card-behind" aria-hidden />}
          <div key={current} className="card"><Card name={current} />{n >= TIMES && <span className="stamp"><Glyph name="check" size={64} /></span>}</div>
          {before && before !== current && <div key={`f${before}`} className="card card-gone" aria-hidden><Card name={before} /><span className="stamp"><Glyph name="check" size={64} /></span></div>}
        </div>
        <div className="warmup-side">
          <p className="warmup-count" aria-live="polite"><TimesDots n={n} /> <strong>{n} de {TIMES}</strong> <span className="muted">{knows ? 'Você já sabe este' : 'Acorde novo'}</span></p>
          {!listen && <button className="tap-pad" disabled={n >= TIMES} onClick={markPlayed}>Toquei {current}<span className="only-mouse">, ou barra de espaço</span></button>}
          <ChordListener name={current} notes={notes} mutedUntil={mutedUntil} semitones={shift} onHeard={(_, counted) => { if (counted) played() }} />
          <ul className="fingers static">
            {steps.map((p) => <li key={p.finger} className="on"><span><i style={{ background: FINGER_COLORS[p.finger] }}>{p.finger}</i>{p.text}</span></li>)}
          </ul>
          <div className="row">
            <button className="btn btn-line" onClick={playExample}><Glyph name="sound" /> Ouvir o {current}</button>
            <button ref={goButton} className="btn btn-big" disabled={!ready} onClick={onGo}><Glyph name="play" /> Ir para a música</button>
          </div>
          {!ready && <p className="muted">{pendingChords.length === 1 ? 'Falta 1 acorde.' : `Faltam ${pendingChords.length} acordes.`}{listen && ' Se o app não reconhecer um acorde que está certo, pare de ouvir e marque você.'}</p>}
        </div>
      </div>
      {children && <details className="warmup-version"><summary>Algum está difícil? Troque a versão ou o tom</summary>{children}</details>}
    </section>
  )
}
