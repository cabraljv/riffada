import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { engine } from '../../audio/engine'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { log } from '../../log/log'
import { semitones, type Tuning } from '../../music/tuning'
import { remaining, nextChord, TIMES, type ChordCounts } from '../../music/warmup'
import { chordNotes, withoutStrings } from '../../music/chart'
import { fingerSteps, voicingFor } from '../../music/chords'
import { useStore } from '../../state/store'
import { FINGER_COLORS } from '../../three/fingers'
import { ChordDiagram } from '../../ui/ChordDiagram'
import { Glyph } from '../../ui/Glyph'
import { useWakeLock } from '../../ui/hooks'
import { ChordListener } from '../../ui/ChordListener'
import { useSpaceBar } from '../../ui/practice/round'
import { useListenPref } from '../../ui/useListen'

/** Time to see that it counted before the card flips. */
const TURN_DELAY = 900
/** Time to celebrate the last chord before the song opens by itself: the hands are on the guitar, not on the mouse. */
const OPENING = 1500

const TimesDots = ({ n }: { n: number }) => <span className="times-dots" aria-hidden>{Array.from({ length: TIMES }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span>

function Card({ name }: { name: string }) {
  return <><strong>{say.chord(name)}</strong><span className="card-name">{say.spokenChord(name)}</span><ChordDiagram name={name} width={190} /></>
}

type Props = {
  chords: string[]
  done: ChordCounts
  onPlayed: (chord: string) => void
  onGo: () => void
  tuning: Tuning
  /** Fret of the capo the person is going to use; 0 without one. */
  capo: number
  /** Version and key: whoever finds a chord hard changes it here, before playing. */
  children?: ReactNode
}

/** Before the song, one card per chord. The song opens by itself once each of them has rung twice. */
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
  /** Through the microphone, the app's example would sound like the person playing. */
  const mutedUntil = useRef(0)
  const turnTimer = useRef(0)
  const lastTap = useRef(-Infinity)
  const goButton = useRef<HTMLButtonElement>(null)
  useWakeLock(!ready)
  // Changing the version or the key during the wait may bring a new chord.
  useEffect(() => () => {
    clearTimeout(turnTimer.current)
    setGoing(false)
  }, [chords])
  useEffect(() => {
    if (ready) goButton.current?.focus()
  }, [ready])

  const show = (c: string) => {
    // Whoever picks a chord wants to play a little more: the song waits for the button.
    clearTimeout(turnTimer.current)
    setGoing(false)
    setBefore('')
    setChoice(c)
  }
  const played = () => {
    const n = (done[current] ?? 0) + 1
    // Without holding the choice, the card would change the very moment the chord is ready.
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
    // A double tap on the button does not count as two strums, nor once the card is ready to flip.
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
  const p = t.songs.warmup

  return (
    <section className="warmup">
      <header>
        <h2>{ready ? p.ready : p.title}</h2>
        <p>{going ? p.opening : ready ? p.readyText : p.text(TIMES)}</p>
      </header>
      <div className="warmup-list" role="group" aria-label={p.list}>
        {chords.map((c) => {
          const v = Math.min(TIMES, done[c] ?? 0)
          return <button key={c} className={v >= TIMES ? 'already-done' : ''} aria-current={c === current || undefined} aria-label={`${say.spokenChord(c)}, ${p.count(v, TIMES)}`} onClick={() => show(c)}><strong>{say.chord(c)}</strong><TimesDots n={v} /></button>
        })}
      </div>
      <div className="warmup-body">
        <div className="table">
          {pendingChords.length > 1 && <div className="card card-behind" aria-hidden />}
          <div key={current} className="card"><Card name={current} />{n >= TIMES && <span className="stamp"><Glyph name="check" size={64} /></span>}</div>
          {before && before !== current && <div key={`f${before}`} className="card card-gone" aria-hidden><Card name={before} /><span className="stamp"><Glyph name="check" size={64} /></span></div>}
        </div>
        <div className="warmup-side">
          <p className="warmup-count" aria-live="polite"><TimesDots n={n} /> <strong>{p.count(n, TIMES)}</strong> <span className="muted">{knows ? p.known : p.new}</span></p>
          {!listen && <button className="tap-pad" disabled={n >= TIMES} onClick={markPlayed}>{t.practice.cards.played(say.chord(current))}<span className="only-mouse">{t.practice.cards.orSpace}</span></button>}
          <ChordListener name={current} notes={notes} mutedUntil={mutedUntil} semitones={shift} onHeard={(_, counted) => { if (counted) played() }} />
          <ul className="fingers static">
            {steps.map((s) => <li key={s.finger} className="on"><span><i style={{ background: FINGER_COLORS[s.finger] }}>{s.finger}</i>{say.finger(s)}</span></li>)}
          </ul>
          <div className="row">
            <button className="btn btn-line" onClick={playExample}><Glyph name="sound" /> {p.listenTo(say.chord(current))}</button>
            <button ref={goButton} className="btn btn-big" disabled={!ready} onClick={onGo}><Glyph name="play" /> {p.toSong}</button>
          </div>
          {!ready && <p className="muted">{p.left(pendingChords.length)}{listen && ` ${p.notRecognized}`}</p>}
        </div>
      </div>
      {children && <details className="warmup-version"><summary>{p.tooHard}</summary>{children}</details>}
    </section>
  )
}
