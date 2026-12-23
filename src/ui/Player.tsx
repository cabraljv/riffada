import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { engine } from '../audio/engine'
import { EMPTY_TALLY, Judge, type Tally } from '../audio/judge'
import { mic, micError } from '../audio/mic'
import { Transport } from '../audio/transport'
import type { Chart } from '../music/chart'
import type { Marks } from '../three/guitar-scene'
import { Glyph } from './Glyph'
import { chordMarks, fretRange, Guitar3D, type GuitarHandle } from './Guitar3D'
import { touchActivity, useLatest, useMedia } from './hooks'
import { Track } from './Track'

type Mode = 'livre' | 'toque' | 'mic'
type Props = {
  chart: Chart
  onDone: (score: number) => void
  onEvent?: (index: number) => void
  doneLabel?: string
  names?: Record<string, string>
  children?: ReactNode
}
const SPEEDS = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25]
const FEEL = [
  { nota: 0.4, nome: 'Travei bastante' },
  { nota: 0.7, nome: 'Quase lá' },
  { nota: 1, nome: 'Saiu limpo' },
]

export function Player({ chart, onDone, onEvent, doneLabel = 'Continuar', names, children }: Props) {
  const wide = useMedia('(min-width: 900px)')
  const px = wide ? 92 : 68
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(0.8)
  const [loop, setLoop] = useState(false)
  const [guide, setGuide] = useState(true)
  const [mode, setMode] = useState<Mode>('livre')
  const [index, setIndex] = useState(-1)
  const [count, setCount] = useState(0)
  const [tally, setTally] = useState<Tally>(EMPTY_TALLY)
  const [result, setResult] = useState<{ score: number | null } | null>(null)
  const [error, setError] = useState('')
  const belt = useRef<HTMLDivElement>(null)
  const guitar = useRef<GuitarHandle>(null)
  const transport = useRef<Transport>(null)
  const judge = useRef<Judge>(null)
  const stopMic = useRef<() => void>(null)
  const latest = useLatest({ onEvent, mode })

  const scale = useLatest(px)
  const paint = useCallback((beat: number) => {
    if (belt.current) belt.current.style.transform = `translate3d(${-beat * scale.current}px,0,0)`
  }, [scale])
  const clearVerdicts = () => belt.current?.querySelectorAll('[data-v]').forEach((e) => e.removeAttribute('data-v'))

  const halt = useCallback(() => {
    transport.current?.stop()
    stopMic.current?.()
    stopMic.current = null
    engine.setGuitarVolume(1)
    engine.setDrumVolume(0.75)
    setPlaying(false)
    setCount(0)
  }, [])
  useEffect(() => () => halt(), [halt])
  // Trocar de música ou de versão recomeça do zero.
  useEffect(() => {
    halt()
    setIndex(-1)
    setResult(null)
    setTally(EMPTY_TALLY)
    clearVerdicts()
    paint(0)
  }, [chart, halt, paint])

  const start = async () => {
    setError('')
    setResult(null)
    setTally(EMPTY_TALLY)
    clearVerdicts()
    engine.start()
    let using = mode
    let listen: ((f: { samples: Float32Array; rate: number; onset: boolean; at: number }) => void) | null = null
    if (mode === 'mic') {
      let last = 0
      try {
        stopMic.current = await mic.listen((f) => {
          if (f.onset) touchActivity()
          if (f.onset || f.at - last > 0.045) {
            last = f.at
            listen?.(f)
          }
        })
      } catch (e) {
        setError(micError(e))
        setMode('livre')
        using = 'livre'
      }
    }
    // Com o microfone aberto, a guia fica muda para o app não avaliar a si mesmo.
    engine.setDrumVolume(using === 'mic' ? 0.4 : 0.75)
    const scored = using !== 'livre'
    const t = new Transport({
      chart, speed, loop: loop && !scored, guide: guide && using !== 'mic', drums: chart.drums !== 'nenhuma', click: chart.drums === 'nenhuma',
      onEnd: () => {
        judge.current?.expire(Infinity)
        const score = scored && judge.current ? judge.current.score : null
        halt()
        setIndex(-1)
        paint(0)
        setResult({ score })
      },
    })
    transport.current = t
    judge.current = scored
      ? new Judge(chart.events, (i) => t.timeOf(chart.events[i].beat), (i, v) => {
          belt.current?.querySelector(`[data-ev="${i}"]`)?.setAttribute('data-v', v)
          setTally(judge.current!.tally)
        }, engine.latency)
      : null
    if (using === 'mic') {
      listen = (f) => {
        if (!judge.current || !t.playing || t.beat < -0.5) return
        if (f.onset) judge.current.onset(f.at)
        judge.current.hear(f.samples, f.rate, f.at)
        judge.current.expire(f.at, 0.42)
      }
    }
    t.play(0)
    setPlaying(true)
  }

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let lastEvent = -1
    let lastLap = 0
    const loopFn = () => {
      raf = requestAnimationFrame(loopFn)
      const t = transport.current!
      if (!t.playing) return
      touchActivity()
      const beat = t.beat
      const lap = Math.max(0, Math.floor(beat / chart.beats))
      const local = beat < 0 ? beat : beat - lap * chart.beats
      paint(beat >= chart.beats && !t.o.loop ? chart.beats : local)
      setCount(beat < 0 ? Math.min(chart.meter, chart.meter + Math.floor(beat) + 1) : 0)
      if (latest.current.mode === 'toque') judge.current?.expire(engine.now)
      let i = -1
      if (beat >= 0) for (let k = 0; k < chart.events.length && chart.events[k].beat <= local + 0.02; k++) i = k
      if (i !== lastEvent || lap !== lastLap) {
        lastEvent = i
        lastLap = lap
        setIndex(i)
        if (i >= 0) {
          guitar.current?.strum(chart.events[i].notes)
          latest.current.onEvent?.(i)
        }
      }
    }
    raf = requestAnimationFrame(loopFn)
    return () => cancelAnimationFrame(raf)
  }, [playing, chart, paint, latest])

  const tap = useCallback(() => {
    if (transport.current?.playing) judge.current?.tap(engine.now)
  }, [])
  const toggle = () => (playing ? (halt(), setIndex(-1), paint(0)) : void start())
  const keys = useLatest({ toggle, tap, playing, mode })
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = keys.current
      // Batendo no ritmo, o espaço é sempre batida, mesmo com o foco ainda no botão de tocar.
      const beating = k.playing && k.mode === 'toque'
      if (e.code !== 'Space' || (!beating && (e.target as HTMLElement).closest('button, a, input, textarea, select'))) return
      e.preventDefault()
      if (e.repeat) return
      if (beating) k.tap()
      else k.toggle()
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && keys.current.playing && keys.current.mode === 'toque') e.preventDefault()
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
    }
  }, [keys])

  const marks = useMemo<Marks>(() => {
    const at = Math.max(0, index)
    const e = chart.events[at]
    if (!e) return { notes: [] }
    const base: Marks = e.chord ? chordMarks(e.chord) : { notes: e.notes }
    const next = chart.events.slice(at + 1).find((n) => (n.chord ? n.chord !== e.chord : true))
    const soon = next && (!e.chord || next.beat - e.beat <= 1)
    return { ...base, next: soon ? next.notes : [] }
  }, [chart, index])
  const frets = useMemo<[number, number]>(() => {
    const all = fretRange(chart.events.flatMap((e) => e.notes))
    if (all[1] - all[0] <= 5) return all[1] <= 4 ? [1, 4] : all
    const here = Math.max(0, index)
    const bar = Math.floor((chart.events[here]?.beat ?? 0) / chart.meter)
    return fretRange(chart.events.filter((e) => Math.abs(Math.floor(e.beat / chart.meter) - bar) <= 1).flatMap((e) => e.notes))
  }, [chart, index])
  const [f0, f1] = frets
  const stableFrets = useMemo<[number, number]>(() => [f0, f1], [f0, f1])

  const bpm = Math.round(chart.bpm * speed)
  const setRate = (s: number) => {
    setSpeed(s)
    transport.current?.setSpeed(s)
  }
  const step = (d: number) => setRate(SPEEDS[Math.min(SPEEDS.length - 1, Math.max(0, SPEEDS.indexOf(speed) + d))])

  return (
    <div className="player">
      <div className="player-stage">
        <Guitar3D ref={guitar} marks={marks} frets={stableFrets} hold views={!playing} label="Guitarra mostrando onde apertar" />
        {count > 0 && <strong key={count} className="count-in" aria-hidden>{count}</strong>}
        {playing && mode !== 'livre' && (
          <div className="combo" aria-hidden>
            <strong key={tally.combo}>{tally.combo}</strong> <span>seguidas</span>
          </div>
        )}
      </div>
      <Track chart={chart} px={px} names={names} ref={belt} />
      {playing && mode === 'toque' && (
        <button className="tap-pad" onPointerDown={tap}>
          Bata aqui no ritmo, ou use a barra de espaço
        </button>
      )}
      {result ? (
        <div className="player-result" role="status">
          {result.score === null ? (
            <>
              <h3>Como foi?</h3>
              <p>Seja honesto. Isso decide o que volta para a revisão.</p>
              <div className="row">
                {FEEL.map((f) => <button key={f.nome} className="btn btn-line" onClick={() => onDone(f.nota)}>{f.nome}</button>)}
              </div>
            </>
          ) : (
            <>
              <h3>{result.score >= 0.85 ? 'Demolidor' : result.score >= 0.55 ? 'Está ganhando corpo' : 'Baixe a velocidade e tente de novo'}</h3>
              <p>{Math.round(result.score * 100)}% no alvo: {tally.otimo} em cheio, {tally.bom} quase, {tally.erro} fora. Maior sequência: {tally.melhor}.</p>
              <button className="btn" onClick={() => onDone(result.score!)}>{doneLabel}</button>
            </>
          )}
          <button className="link" onClick={() => void start()}><Glyph name="repetir" size={18} /> Tocar outra vez</button>
        </div>
      ) : (
        <div className="controls">
          <button className="play" onClick={toggle} aria-label={playing ? 'Parar' : 'Tocar'}><Glyph name={playing ? 'parar' : 'tocar'} size={30} /></button>
          <div className="stepper" role="group" aria-label="Velocidade">
            <button onClick={() => step(-1)} disabled={speed === SPEEDS[0]} aria-label="Mais devagar"><Glyph name="menos" /></button>
            <span><strong>{Math.round(speed * 100)}%</strong><small>{bpm} bpm</small></span>
            <button onClick={() => step(1)} disabled={speed === SPEEDS[SPEEDS.length - 1]} aria-label="Mais rápido"><Glyph name="mais" /></button>
          </div>
          <div className="segmented" role="radiogroup" aria-label="Como avaliar">
            {([['livre', 'Só tocar'], ['toque', 'Bater no ritmo'], ['mic', 'Ouvir pelo microfone']] as const).map(([m, nome]) => (
              <button key={m} data-precisa={m === 'mic' ? 'aparelho' : undefined} role="radio" aria-checked={mode === m} disabled={playing} onClick={() => setMode(m)}>{nome}</button>
            ))}
          </div>
          <label className="switch"><input type="checkbox" checked={guide && mode !== 'mic'} disabled={playing || mode === 'mic'} onChange={(e) => setGuide(e.target.checked)} /> Guitarra-guia</label>
          <label className="switch"><input type="checkbox" checked={loop && mode === 'livre'} disabled={playing || mode !== 'livre'} onChange={(e) => setLoop(e.target.checked)} /> Repetir sem parar</label>
        </div>
      )}
      {playing && loop && mode === 'livre' && <button className="btn btn-line self-center" onClick={() => { halt(); setIndex(-1); paint(0); setResult({ score: null }) }}>Terminei</button>}
      {mode === 'mic' && !playing && !result && <p className="hint">Use fone de ouvido, para o microfone escutar só a guitarra. A guia fica muda.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {children}
    </div>
  )
}
