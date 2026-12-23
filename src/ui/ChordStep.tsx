import { useEffect, useMemo, useRef, useState } from 'react'
import { CHORD_OK, chordMatch, chroma, NoteEar } from '../audio/detect'
import { oQueSoou } from '../audio/afinador'
import { mic, micError } from '../audio/mic'
import { chordNotes, noteMidi } from '../music/chart'
import { fingerSteps, voicingFor } from '../music/chords'
import { posicaoProvavel } from '../music/braco'
import { noteName, spokenChord } from '../music/theory'
import { log } from '../log/log'
import { useStore } from '../state/store'
import { FINGER_COLORS } from './fingers'
import { ChordDiagram } from './ChordDiagram'
import { Dedos } from './Dedos'
import { Glyph } from './Glyph'
import { Acerto, useAcerto } from './Acerto'
import { InputButton } from './InputPicker'
import { useOuvir } from './treino/rodada'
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
  const [ouvir] = useOuvir()
  const { festa, acertou } = useAcerto()
  /** Pelo microfone, até quando ignorar o som que o próprio app fez. */
  const calado = useRef(0)
  const fim = useRef(0)
  useEffect(() => () => clearTimeout(fim.current), [])
  // Dedos no lugar: já dá para tocar de verdade, sem procurar botão.
  useEffect(() => {
    if (!full || !ouvir) return
    setHeard({})
    setPhase('cordas')
  }, [full]) // eslint-disable-line react-hooks/exhaustive-deps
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
      if (gone || f.at < calado.current) return
      if (phase === 'cordas') {
        const n = notes.find((x) => !heard[x.string])
        const ouviu = n && ear.feed(f, noteMidi(n))
        // A 6ª e a 1ª são as duas Mi: com o som claro, a oitava diz qual delas soou.
        const som = ouviu && oQueSoou(f, ouviu.midi)
        const got = ouviu && som && { ok: som.exata ? som.midi === noteMidi(n) : ouviu.ok, midi: som.midi, exata: som.exata }
        if (got) log.ev({ tipo: 'acorde', acorde: chord, como: 'ouvido', ok: got.ok, corda: 6 - n!.string, ...(got.ok ? {} : { soou: noteName(got.midi) }), ms: Date.now() - t0 })
        if (got?.ok) {
          setWrong('')
          guitar.current?.strum([n!])
          calado.current = acertou(noteName(noteMidi(n!)), false, Object.keys(heard).length)
          setHeard((h) => ({ ...h, [n!.string]: true }))
        } else if (got) {
          if (!got.exata && (got.midi - noteMidi(n!)) % 12 === 0) return
          setWrong(noteName(got.midi))
          const onde = posicaoProvavel(got.midi, n!, got.exata) ?? posicaoProvavel(got.midi, n!)
          if (onde) guitar.current?.erra(onde.string, onde.fret)
        }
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
          acertou(`${chord}!`)
          guitar.current?.strum(notes)
          log.ev({ tipo: 'acorde', acorde: chord, como: 'ouvido', ok: true, ms: Date.now() - t0 })
          practiced(chord, true)
          // Um instante para ver que acertou, antes de a lição seguir.
          fim.current = window.setTimeout(() => onDone(1), 1100)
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
        <Guitar3D ref={guitar} marks={marks} frets={frets} corda={target?.string} views hold label={`Acorde ${spokenChord(chord)} no braço da guitarra`} />
        <Acerto festa={festa} />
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
            <Dedos marks={marks} soltas={false} />
            <div className="string-check">
              {notes.map((n) => (
                <span key={n.string} className={heard[n.string] ? 'ok' : n === target ? 'now' : ''}>
                  {heard[n.string] ? <Glyph name="certo" size={18} /> : `${6 - n.string}ª`}
                </span>
              ))}
            </div>
            <p aria-live="polite">{target ? `${wrong ? `Ouvi ${wrong}, e aqui é ${noteName(noteMidi(target))}. ` : ''}Toque só a ${6 - target.string}ª corda. Se não reconhecer, o som está abafado: ajuste o dedo.` : `Todas soaram. Agora bata o ${chord} inteiro.`}</p>
            <div className="meter"><i style={{ transform: `scaleX(${level})` }} /></div>
            {tips.map((t) => <p key={t} className="tip">{t}</p>)}
            <div className="row">
              <InputButton listening trocavel />
              <button className="btn btn-line" onClick={() => setPhase('montar')}>Avaliar sem ouvir</button>
            </div>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </div>
  )
}
