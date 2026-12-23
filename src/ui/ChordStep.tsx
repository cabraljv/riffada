import { useEffect, useMemo, useRef, useState } from 'react'
import { CHORD_OK, chordMatch, chroma, NoteEar } from '../audio/detect'
import { engine } from '../audio/engine'
import { mic, micError } from '../audio/mic'
import { chordNotes, noteMidi } from '../music/chart'
import { fingerSteps, voicingFor } from '../music/chords'
import { noteName, spokenChord } from '../music/theory'
import { log } from '../log/log'
import { useStore } from '../state/store'
import { FINGER_COLORS } from './fingers'
import { ChordDiagram } from './ChordDiagram'
import { Glyph } from './Glyph'
import { chordMarks, fretRange, Guitar3D, type GuitarHandle } from './Guitar3D'

/** Monta um acorde dedo por dedo, toca, e confere cada corda pelo microfone. */
export function ChordStep({ chord, tips, onDone }: { chord: string; tips: string[]; onDone: (score: number) => void }) {
  const practiced = useStore((s) => s.practiced)
  const v = voicingFor(chord)!
  const steps = useMemo(() => fingerSteps(v), [v])
  const [shown, setShown] = useState(0)
  const [heard, setHeard] = useState<Record<number, boolean>>({})
  const [phase, setPhase] = useState<'montar' | 'cordas' | 'cheio'>('montar')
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
  const target = phase === 'cordas' ? notes.find((n) => !heard[n.string]) : undefined

  useEffect(() => {
    if (phase === 'montar') return
    let stop: (() => void) | null = null
    let gone = false
    let good = 0
    let last = 0
    const ear = new NoteEar()
    const t0 = Date.now()
    mic.listen((f) => {
      if (phase === 'cordas') {
        const n = notes.find((x) => !heard[x.string])
        const got = n && ear.feed(f, noteMidi(n))
        if (got) log.ev({ tipo: 'acorde', acorde: chord, como: 'ouvido', ok: got.ok, corda: 6 - n!.string, ...(got.ok ? {} : { soou: noteName(got.midi) }), ms: Date.now() - t0 })
        if (got?.ok) {
          setWrong('')
          setHeard((h) => ({ ...h, [n!.string]: true }))
        } else if (got) setWrong(noteName(got.midi))
      }
      if (f.at - last < 0.06) return
      last = f.at
      setLevel(Math.min(1, f.level * 8))
      if (f.level < 0.008) return void (good = 0)
      if (phase === 'cheio') {
        good = chordMatch(chroma(f.samples, f.rate), chord) >= CHORD_OK ? good + 1 : 0
        if (good >= 4) {
          gone = true
          stop?.()
          engine.jingle('acerto')
          log.ev({ tipo: 'acorde', acorde: chord, como: 'ouvido', ok: true, ms: Date.now() - t0 })
          practiced(chord, true)
          onDone(1)
        }
      }
    }).then((s) => (gone ? s() : (stop = s)), (e) => {
      setError(micError(e))
      setPhase('montar')
    })
    return () => {
      gone = true
      stop?.()
    }
  }, [phase, heard, chord, notes]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase === 'cordas' && notes.every((n) => heard[n.string])) setPhase('cheio')
  }, [heard, notes, phase])

  const rate = (score: number) => {
    log.ev({ tipo: 'acorde', acorde: chord, como: 'autoavaliado', ok: score === 1, ms: 0 })
    log.ev({ tipo: 'autoavaliacao', alvo: `acorde:${chord}`, nota: score })
    practiced(chord, score === 1)
    onDone(score)
  }

  return (
    <div className="lesson-split">
      <div className="lesson-stage">
        <Guitar3D ref={guitar} marks={target ? { ...marks, notes: [target], muted: [] , barre: undefined } : marks} frets={frets} views hold label={`Acorde ${spokenChord(chord)} no braço da guitarra`} />
      </div>
      <div className="lesson-side">
        <header className="chord-head">
          <div>
            <h2>{chord}</h2>
            <p className="muted">{spokenChord(chord)}</p>
          </div>
          <ChordDiagram name={chord} width={120} />
        </header>
        {phase === 'montar' ? (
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
                  <button className="btn btn-line" onClick={() => guitar.current?.strum(notes, true)}><Glyph name="som" /> Ouvir</button>
                  <button className="btn btn-line" onClick={() => notes.forEach((n, i) => setTimeout(() => guitar.current?.strum([n], true), i * 420))}>Corda por corda</button>
                  <button data-precisa="aparelho" className="btn btn-line" onClick={() => { setHeard({}); setPhase('cordas') }}><Glyph name="mic" /> Conferir tocando</button>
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
            <div className="string-check">
              {notes.map((n) => (
                <span key={n.string} className={heard[n.string] ? 'ok' : n === target ? 'now' : ''}>
                  {heard[n.string] ? <Glyph name="certo" size={18} /> : `${6 - n.string}ª`}
                </span>
              ))}
            </div>
            <p aria-live="polite">{target ? `${wrong ? `Ouvi ${wrong}, e aqui é ${noteName(noteMidi(target))}. ` : ''}Toque só a ${6 - target.string}ª corda. Se não reconhecer, o som está abafado: ajuste o dedo.` : `Todas soaram. Agora bata o ${chord} inteiro.`}</p>
            <div className="meter"><i style={{ transform: `scaleX(${level})` }} /></div>
            <button className="btn btn-line" onClick={() => setPhase('montar')}>Parar de ouvir</button>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </div>
  )
}
