import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { engine } from '../audio/engine'
import { EMPTY_TALLY, Judge, ONSET_BACK, worstSpot, type Outcome, type Spot, type Tally, type Verdict } from '../audio/judge'
import { mic, micError } from '../audio/mic'
import { retorno } from '../audio/retorno'
import { log } from '../log/log'
import { useStore } from '../state/store'
import { Transport } from '../audio/transport'
import type { Chart } from '../music/chart'
import type { Marks } from './fingers'
import { chordMarks, fretRange, type GuitarHandle } from './Guitar3D'
import { touchActivity, useLatest, useWakeLock } from './hooks'
import { Signal, type HudState } from './hud/types'
import type { Mode } from '../audio/modo'

const SPEEDS = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25]
const MOOD: Record<Verdict, number> = { otimo: 0.05, bom: 0.02, erro: -0.08 }

/** Dedos do evento atual e contorno do próximo; casas que a câmera deve mostrar. */
function useStageView(chart: Chart, index: number) {
  const marks = useMemo<Marks>(() => {
    const at = Math.max(0, index)
    const e = chart.events[at]
    if (!e) return { notes: [] }
    const base: Marks = e.chord ? chordMarks(e.chord) : { notes: e.notes }
    const next = chart.events.slice(at + 1).find((n) => (n.chord ? n.chord !== e.chord : true))
    const soon = next && (!e.chord || next.beat - e.beat <= 1)
    return { ...base, next: soon ? next.notes : [] }
  }, [chart, index])
  const range = useMemo<[number, number]>(() => {
    const all = fretRange(chart.events.flatMap((e) => e.notes))
    if (all[1] - all[0] <= 5) return all[1] <= 4 ? [1, 4] : all
    const here = Math.max(0, index)
    const bar = Math.floor((chart.events[here]?.beat ?? 0) / chart.meter)
    return fretRange(chart.events.filter((e) => Math.abs(Math.floor(e.beat / chart.meter) - bar) <= 1).flatMap((e) => e.notes))
  }, [chart, index])
  const [a, b] = range
  const frets = useMemo<[number, number]>(() => [a, b], [a, b])
  return { marks, frets }
}

type Tentativa = { tid: string; t0: number }
type Opcoes = {
  onEvent?: (index: number) => void
  /** Compassos [de, até) da música, quando o chart é só um pedaço. */
  trecho?: [number, number]
  /** Troca o que a barra de espaço faz com a música parada, para quem controla as voltas por conta própria. */
  onPlay?: () => void
}

export function usePlayer(chart: Chart, { onEvent, trecho, onPlay }: Opcoes = {}) {
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(0.8)
  const [loop, setLoop] = useState(false)
  const [guide, setGuide] = useState(true)
  const [drums, setDrums] = useState(true)
  const [click, setClick] = useState(chart.drums === 'nenhuma')
  const mode = useStore((x) => x.avaliar)
  const cable = useStore((x) => x.cabo)
  const setPref = useStore((x) => x.set)
  const setMode = useCallback((avaliar: Mode) => setPref({ avaliar }), [setPref])
  const [index, setIndex] = useState(-1)
  const [count, setCount] = useState(0)
  const [tally, setTally] = useState<Tally>(EMPTY_TALLY)
  const [crowd, setCrowd] = useState(0.5)
  const [result, setResult] = useState<{ score: number | null; spot: Spot | null; mudo?: boolean } | null>(null)
  const [error, setError] = useState('')
  const guitar = useRef<GuitarHandle>(null)
  const transport = useRef<Transport>(null)
  const judge = useRef<Judge>(null)
  const stopMic = useRef<() => void>(null)
  const attempt = useRef<Tentativa>(null)
  /** Última tentativa, para ligar a autoavaliação a ela. */
  const last = useRef('')
  const run = useRef(0)
  /** Atraso do aparelho já aprendido: vale para a próxima volta no mesmo modo. */
  const lag = useRef<{ mode: Mode; s: number } | null>(null)
  const latest = useLatest({ onEvent, mode })
  const [frame] = useState(() => new Signal<[number]>())
  const [outcome] = useState(() => new Signal<[number, Outcome | null]>())

  /** Fecha a tentativa no registro. Parar no meio também conta: desistir é informação. */
  const close = useCallback((completa: boolean) => {
    const a = attempt.current
    if (!a) return
    attempt.current = null
    const j = judge.current
    const { otimo, bom, erro, melhor } = j?.tally ?? EMPTY_TALLY
    log.ev({ tipo: 'fim', tid: a.tid, completa, nota: j?.awake ? j.score : null, otimo, bom, erro, sequencia: melhor, ms: Date.now() - a.t0 })
  }, [])

  const halt = useCallback(() => {
    close(false)
    run.current++
    transport.current?.stop()
    stopMic.current?.()
    stopMic.current = null
    engine.setDrumVolume(0.75)
    setPlaying(false)
    setCount(0)
  }, [close])
  const rewind = useCallback(() => {
    halt()
    setIndex(-1)
    frame.emit(0)
  }, [halt, frame])
  useEffect(() => () => halt(), [halt])
  // A guitarra no fone já fica com o som da música assim que ela abre.
  useEffect(() => retorno.tocar(chart.tone), [chart.tone])
  const fresh = useCallback(() => {
    setResult(null)
    setTally(EMPTY_TALLY)
    setCrowd(0.5)
    outcome.emit(-1, null)
  }, [outcome])
  // Trocar de música ou de versão recomeça do zero.
  useEffect(() => {
    rewind()
    fresh()
  }, [chart, rewind, fresh])
  // Em segundo plano o navegador segura os relógios e a banda atravessa: melhor parar.
  useEffect(() => {
    const hide = () => document.hidden && transport.current?.playing && rewind()
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [rewind])
  useWakeLock(playing)
  // Os interruptores valem na hora, com a música tocando.
  useEffect(() => {
    const t = transport.current
    if (t) Object.assign(t.o, { guide: guide && (mode !== 'mic' || cable), drums, click })
  }, [guide, drums, click, mode, cable, playing])

  const start = async () => {
    // Nunca duas bandas ao mesmo tempo: o que estiver tocando ou abrindo para aqui.
    halt()
    const id = ++run.current
    setError('')
    fresh()
    engine.start()
    let using = mode
    let listen: ((f: { samples: Float32Array; rate: number; onset: boolean; at: number }) => void) | null = null
    if (mode === 'mic') {
      try {
        const off = await mic.listen((f) => {
          if (f.onset) touchActivity()
          listen?.(f)
        })
        // A pessoa pode ter saído da tela enquanto o navegador pedia permissão.
        if (id !== run.current) return off()
        stopMic.current = off
        mic.onLost = () => {
          if (id !== run.current) return
          rewind()
          setError('A entrada de áudio foi desconectada. Ligue o cabo e toque de novo.')
        }
      } catch (e) {
        if (id !== run.current) return
        setError(micError(e))
        setMode('livre')
        using = 'livre'
      }
    }
    // No microfone, a guia fica muda e a banda baixa, para o app não avaliar a si mesmo. No cabo não precisa.
    const open = using === 'mic' && !cable
    engine.setDrumVolume(open ? 0.4 : 0.75)
    const scored = using !== 'livre'
    const t = new Transport({
      chart, speed, loop: loop && !scored, guide: guide && !open, drums, click,
      onEnd: () => {
        judge.current?.expire(Infinity)
        const score = scored && judge.current ? judge.current.score : null
        const spot = scored && judge.current ? worstSpot(chart.events, judge.current.outcomes, chart.meter, chart.beats / chart.meter) : null
        const mudo = scored && !judge.current?.awake
        if (scored && judge.current && !mudo) lag.current = { mode: using, s: judge.current.delay }
        close(true)
        rewind()
        setResult({ score, spot, mudo })
      },
    })
    transport.current = t
    const tid = log.novaTentativa()
    last.current = tid
    judge.current = scored
      ? new Judge(chart.events, (i) => t.timeOf(chart.events[i].beat), (i, o) => {
          outcome.emit(i, o)
          const e = chart.events[i]
          log.ev({
            tipo: 'nota', tid, i, tempo: e.beat, compasso: Math.floor(e.beat / chart.meter) + (trecho?.[0] ?? 0), v: o.v, motivo: o.motivo, soou: o.soou, desvio: o.ms, deslize: o.deslize,
            alvo: { acorde: e.chord, notas: e.notes.map((n) => ({ corda: n.string, casa: n.fret, dedo: n.finger })), tecnica: e.tech, palhetada: e.stroke },
            anterior: chart.events[i - 1]?.chord, bpm: Math.round(chart.bpm * t.o.speed), modo: using, ouvindo: judge.current!.awake,
          })
          setTally(judge.current!.tally)
          setCrowd((c) => Math.min(1, Math.max(0, c + MOOD[o.v])))
        }, lag.current?.mode === using ? lag.current.s : engine.latency)
      : null
    if (using === 'mic') {
      listen = (f) => {
        if (!judge.current || !t.playing || t.beat < -0.5) return
        if (f.onset) judge.current.onset(f.at - ONSET_BACK)
        judge.current.hear(f.samples, f.rate, f.at)
        judge.current.expire(f.at, 0.42)
      }
    }
    attempt.current = { tid, t0: Date.now() }
    log.ev({
      tipo: 'tentativa', tid, estilo: chart.kind, modo: using, bpm: chart.bpm, velocidade: speed, compassos: chart.beats / chart.meter, eventos: chart.events.length,
      ...(trecho ? { trecho } : {}), repetir: t.o.loop, guia: t.o.guide, bateria: drums, clique: click, // O nome de um fone pode trazer o nome da pessoa; o da pedaleira ou placa interessa.
      entrada: cable ? useStore.getState().entrada.nome : '', cabo: cable, latencia: engine.latency,
    })
    t.play(0)
    setPlaying(true)
  }

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let lastEvent = -1
    let lastLap = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = transport.current!
      if (!t.playing) return
      touchActivity()
      const beat = t.beat
      const lap = Math.max(0, Math.floor(beat / chart.beats))
      const local = beat < 0 ? beat : beat - lap * chart.beats
      frame.emit(beat >= chart.beats && !t.o.loop ? chart.beats : local)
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
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, chart, frame, latest])

  const tap = useCallback(() => {
    if (transport.current?.playing) judge.current?.tap(engine.now)
  }, [])
  const toggle = () => (playing ? rewind() : void start())
  const at = SPEEDS.indexOf(speed)
  const step = (d: number) => {
    const s = SPEEDS[Math.min(SPEEDS.length - 1, Math.max(0, at + d))]
    setSpeed(s)
    transport.current?.setSpeed(s)
  }
  const keys = useLatest({ toggle: playing ? toggle : (onPlay ?? toggle), tap, playing, mode })
  useEffect(() => {
    // Batendo no ritmo, o espaço é sempre batida, mesmo com o foco ainda no botão de tocar.
    const beating = () => keys.current.playing && keys.current.mode === 'toque'
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || (!beating() && (e.target as HTMLElement).closest('button, a, input, textarea, select, summary'))) return
      e.preventDefault()
      if (e.repeat) return
      if (beating()) keys.current.tap()
      else keys.current.toggle()
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && beating()) e.preventDefault()
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
    }
  }, [keys])

  const { marks, frets } = useStageView(chart, index)
  const hud: HudState = {
    chart, playing, count, tally, crowd, marks, frets, guitar, frame, outcome,
    c: { toggle, speed, step, slowest: at === 0, fastest: at === SPEEDS.length - 1, mode, loop, setLoop, guide, setGuide, drums, setDrums, click, setClick },
  }
  return { hud, last, result, error, tap, start, setMode, setSpeed: (x: number) => setSpeed(x), stop: () => { rewind(); setResult({ score: null, spot: null }) } }
}
