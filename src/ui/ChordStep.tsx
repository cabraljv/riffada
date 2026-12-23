import { useEffect, useMemo, useRef, useState } from 'react'
import { StringEar } from '../audio/string-ear'
import { CHORD_OK, chordMatch, chroma } from '../audio/detect'
import { chordNotes, noteMidi } from '../music/chart'
import { fingerSteps, voicingFor } from '../music/chords'
import { noteName, spokenChord, stringNumber } from '../music/theory'
import { log } from '../log/log'
import { useStore } from '../state/store'
import { FINGER_COLORS } from '../three/fingers'
import { ChordDiagram } from './ChordDiagram'
import { FingerList } from './FingerList'
import { Glyph } from './Glyph'
import { HitParty, useHitParty } from './HitParty'
import { InputButton } from './InputPicker'
import { useListen, useListenPref } from './useListen'
import { chordMarks, fretRange, Guitar3D, type GuitarHandle } from './Guitar3D'

/** O que o ouvido guarda de um quadro para o outro. */
const begin = () => ({ ear: new StringEar(), t0: Date.now(), last: 0, streak: 0, finished: false })

/** Monta um acorde dedo por dedo, toca, e confere cada corda pelo microfone. */
export function ChordStep({ chord, tips, onDone }: { chord: string; tips: string[]; onDone: (score: number) => void }) {
  const practiced = useStore((s) => s.practiced)
  const v = voicingFor(chord)!
  const steps = useMemo(() => fingerSteps(v), [v])
  const [shown, setShown] = useState(0)
  const [heard, setHeard] = useState<Record<number, boolean>>({})
  const [phase, setPhase] = useState<'build' | 'strings' | 'filled'>('build')
  const [level, setLevel] = useState(0)
  const [error, setError] = useState('')
  const [wrong, setWrong] = useState('')
  const guitar = useRef<GuitarHandle>(null)
  const notes = useMemo(() => chordNotes(chord), [chord])
  const full = shown >= steps.length
  const marks = useMemo(() => chordMarks(chord, full ? undefined : (steps[shown - 1]?.finger ?? 0)), [chord, full, shown, steps])
  const frets = useMemo(() => {
    const r = fretRange(notes)
    return (r[1] <= 4 ? [1, 4] : r) as [number, number]
  }, [notes])
  const [listen] = useListenPref()
  const { party, hit } = useHitParty()
  /** Pelo microfone, até quando ignorar o som que o próprio app fez. */
  const mutedUntil = useRef(0)
  const finishTimer = useRef(0)
  useEffect(() => () => clearTimeout(finishTimer.current), [])
  const startCheck = () => {
    setError('')
    setHeard({})
    setPhase('strings')
  }
  // Dedos no lugar: já dá para tocar de verdade, sem procurar botão.
  useEffect(() => {
    if (full && listen) startCheck()
  }, [full]) // eslint-disable-line react-hooks/exhaustive-deps
  const target = phase === 'strings' ? notes.find((n) => !heard[n.string]) : undefined

  const [ear] = useState(() => ({ current: begin() }))
  // Cada corda começa com o ouvido limpo.
  useEffect(() => {
    ear.current = begin()
  }, [phase, heard, chord, ear])
  useListen(phase !== 'build', (f) => {
    const e = ear.current
    if (e.finished || f.at < mutedUntil.current) return
    const r = target && e.ear.hear(f, target)
    if (r) {
      log.add({ type: 'chord', chord: chord, how: 'heard', ok: r.ok, string: stringNumber(target.string), ...(r.ok ? {} : { heard: noteName(r.midi) }), ms: Date.now() - e.t0 })
      if (r.ok) {
        setWrong('')
        guitar.current?.strum([target])
        mutedUntil.current = hit(noteName(noteMidi(target)), false, Object.keys(heard).length)
        setHeard((h) => ({ ...h, [target.string]: true }))
      } else {
        setWrong(noteName(r.midi))
        if (r.where) guitar.current?.markMiss(r.where.string, r.where.fret)
      }
    }
    if (f.at - e.last < 0.06) return
    e.last = f.at
    setLevel(Math.min(1, f.level * 8))
    if (phase !== 'filled') return
    e.streak = f.level >= 0.008 && chordMatch(chroma(f.samples, f.rate), chord) >= CHORD_OK ? e.streak + 1 : 0
    if (e.streak < 4) return
    e.finished = true
    hit(`${chord}!`)
    guitar.current?.strum(notes)
    log.add({ type: 'chord', chord: chord, how: 'heard', ok: true, ms: Date.now() - e.t0 })
    practiced(chord, true)
    // Um instante para ver que acertou, antes de a lição seguir.
    finishTimer.current = window.setTimeout(() => onDone(1), 1100)
  }, (msg) => {
    setError(msg)
    setPhase('build')
  })

  useEffect(() => {
    if (phase === 'strings' && notes.every((n) => heard[n.string])) setPhase('filled')
  }, [heard, notes, phase])

  const rate = (score: number) => {
    log.add({ type: 'chord', chord: chord, how: 'self-rated', ok: score === 1, ms: 0 })
    log.add({ type: 'self-rating', target: `chord:${chord}`, score: score })
    practiced(chord, score === 1)
    onDone(score)
  }

  return (
    <div className="lesson-split">
      <div className="lesson-stage">
        <Guitar3D ref={guitar} marks={marks} frets={frets} string={target?.string} views hold label={`Acorde ${spokenChord(chord)} no braço da guitarra`} />
        <HitParty party={party} />
      </div>
      <div className="lesson-side">
        <header className="chord-head">
          <div>
            <h2>{chord}</h2>
            <p className="muted">{spokenChord(chord)}</p>
          </div>
          <ChordDiagram name={chord} width={120} />
        </header>
        {phase === 'build' ? (
          <>
            <ol className="fingers">
              {steps.map((s, i) => (
                <li key={s.finger} className={i < shown ? 'on' : i === shown ? 'now' : ''}>
                  <button onClick={() => setShown(i + 1)}>
                    <i style={{ background: FINGER_COLORS[s.finger] }}>{s.finger}</i>
                    {s.text}
                  </button>
                </li>
              ))}
            </ol>
            {!full ? (
              <button className="btn" onClick={() => setShown(shown + 1)}>{shown === 0 ? 'Colocar o primeiro dedo' : 'Próximo dedo'}</button>
            ) : (
              <>
                {tips.map((t) => <p key={t} className="tip">{t}</p>)}
                <div className="row">
                  <button className="btn btn-line" onClick={() => guitar.current?.strum(notes, true)}><Glyph name="sound" /> Ouvir</button>
                  <button className="btn btn-line" onClick={() => notes.forEach((n, i) => setTimeout(() => guitar.current?.strum([n], true), i * 420))}>Corda por corda</button>
                  <button data-precisa="device" className="btn btn-line" onClick={startCheck}><Glyph name="mic" /> Conferir tocando</button>
                </div>
                <div className="rate">
                  <p>Toque algumas vezes na sua guitarra. Como saiu?</p>
                  <div className="row">
                    <button className="btn btn-line" onClick={() => rate(0.4)}>Ainda abafado</button>
                    <button className="btn btn-line" onClick={() => rate(0.7)}>Quase</button>
                    <button className="btn" onClick={() => rate(1)}>Saiu limpo</button>
                  </div>
                </div>
              </>
            )}
          </>
        ) : (
          <div className="listening">
            <FingerList marks={marks} open={false} />
            <div className="string-check">
              {notes.map((n) => (
                <span key={n.string} className={heard[n.string] ? 'ok' : n === target ? 'now' : ''}>
                  {heard[n.string] ? <Glyph name="check" size={18} /> : `${6 - n.string}ª`}
                </span>
              ))}
            </div>
            <p aria-live="polite">{target ? `${!wrong ? '' : wrong === noteName(noteMidi(target)) ? `Ouvi ${wrong}, mas de outra corda. ` : `Ouvi ${wrong}, e aqui é ${noteName(noteMidi(target))}. `}Toque só a ${6 - target.string}ª corda. Se não reconhecer, o som está abafado: ajuste o dedo.` : `Todas soaram. Agora bata o ${chord} inteiro.`}</p>
            <div className="meter"><i style={{ transform: `scaleX(${level})` }} /></div>
            {tips.map((t) => <p key={t} className="tip">{t}</p>)}
            <div className="row">
              <InputButton listening switchable />
              <button className="btn btn-line" onClick={() => setPhase('build')}>Avaliar sem ouvir</button>
            </div>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </div>
  )
}
