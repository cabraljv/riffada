import { useEffect, useMemo, useRef, useState } from 'react'
import { StringEar } from '../audio/string-ear'
import { CHORD_OK, chordMatch, chroma } from '../audio/detect'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { chordNotes, noteMidi } from '../music/chart'
import { fingerSteps, voicingFor } from '../music/chords'
import { noteName, stringNumber } from '../music/theory'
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

/** What the ear keeps from one frame to the next. */
const begin = () => ({ ear: new StringEar(), t0: Date.now(), last: 0, streak: 0, finished: false })

/** Builds a chord finger by finger, plays it, and checks each string through the microphone. */
export function ChordStep({ chord, tips, onDone }: { chord: string; tips: string[]; onDone: (score: number) => void }) {
  const x = t.lesson.chord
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
  /** With the microphone, until when to ignore the sound the app itself made. */
  const mutedUntil = useRef(0)
  const finishTimer = useRef(0)
  useEffect(() => () => clearTimeout(finishTimer.current), [])
  const startCheck = () => {
    setError('')
    setHeard({})
    setPhase('strings')
  }
  // Fingers in place: ready to play for real, without looking for a button.
  useEffect(() => {
    if (full && listen) startCheck()
  }, [full]) // eslint-disable-line react-hooks/exhaustive-deps
  const target = phase === 'strings' ? notes.find((n) => !heard[n.string]) : undefined

  const [ear] = useState(() => ({ current: begin() }))
  // Each string starts with a fresh ear.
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
    hit(`${say.chord(chord)}!`)
    guitar.current?.strum(notes)
    log.add({ type: 'chord', chord: chord, how: 'heard', ok: true, ms: Date.now() - e.t0 })
    practiced(chord, true)
    // A moment to see it was right, before the lesson moves on.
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

  const wanted = target && noteName(noteMidi(target))
  const heardWrong = wrong && wanted && (wrong === wanted ? x.heardElsewhere(wrong) : x.heardInstead(wrong, wanted))

  return (
    <div className="lesson-split">
      <div className="lesson-stage">
        <Guitar3D ref={guitar} marks={marks} frets={frets} string={target?.string} views hold label={x.label(say.spokenChord(chord))} />
        <HitParty party={party} />
      </div>
      <div className="lesson-side">
        <header className="chord-head">
          <div>
            <h2>{say.chord(chord)}</h2>
            <p className="muted">{say.spokenChord(chord)}</p>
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
                    {say.finger(s)}
                  </button>
                </li>
              ))}
            </ol>
            {!full ? (
              <button className="btn" onClick={() => setShown(shown + 1)}>{shown === 0 ? x.firstFinger : x.nextFinger}</button>
            ) : (
              <>
                {tips.map((tip) => <p key={tip} className="tip">{tip}</p>)}
                <div className="row">
                  <button className="btn btn-line" onClick={() => guitar.current?.strum(notes, true)}><Glyph name="sound" /> {t.common.listen}</button>
                  <button className="btn btn-line" onClick={() => notes.forEach((n, i) => setTimeout(() => guitar.current?.strum([n], true), i * 420))}>{x.stringByString}</button>
                  <button data-needs="device" className="btn btn-line" onClick={startCheck}><Glyph name="mic" /> {x.check}</button>
                </div>
                <div className="rate">
                  <p>{x.howWasIt}</p>
                  <div className="row">
                    <button className="btn btn-line" onClick={() => rate(0.4)}>{x.muffled}</button>
                    <button className="btn btn-line" onClick={() => rate(0.7)}>{x.almost}</button>
                    <button className="btn" onClick={() => rate(1)}>{x.clean}</button>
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
                  {heard[n.string] ? <Glyph name="check" size={18} /> : t.music.ordinal(stringNumber(n.string))}
                </span>
              ))}
            </div>
            <p aria-live="polite">{target ? [heardWrong, x.playOnly(stringNumber(target.string))].filter(Boolean).join(' ') : x.strumAll(say.chord(chord))}</p>
            <div className="meter"><i style={{ transform: `scaleX(${level})` }} /></div>
            {tips.map((tip) => <p key={tip} className="tip">{tip}</p>)}
            <div className="row">
              <InputButton listening switchable />
              <button className="btn btn-line" onClick={() => setPhase('build')}>{x.rateMyself}</button>
            </div>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </div>
  )
}
