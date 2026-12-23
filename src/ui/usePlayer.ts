import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { engine } from '../audio/engine'
import { mic } from '../audio/mic'
import { monitor } from '../audio/monitor'
import { log } from '../log/log'
import type { Chart } from '../music/chart'
import { useStore } from '../state/store'
import type { Mode } from '../types/mode'
import { Session, type PlaySettings, type PlayableRecording } from '../play/session'
import type { GuitarHandle } from './Guitar3D'
import { touchActivity, useLatest, useWakeLock } from './hooks'
import type { HudState } from './hud/types'
import { enterFullscreen } from './fullscreen'
import { usePlayKey } from './usePlayKey'
import { useGuitarView } from './useGuitarView'

const SPEEDS = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25]

type Options = {
  onEvent?: (index: number) => void
  /** Compassos [de, até) da música, quando o chart é só um pedaço. */
  section?: [number, number]
  /** Troca o que a barra de espaço faz com a música parada, para quem controla as voltas por conta própria. */
  onPlay?: () => void
  /** Toca junto com ela. O chart precisa trazer as `marcas` da mesma gravação. */
  recording?: PlayableRecording
}

/** Liga uma Sessao à tela: guarda os ajustes, conta os quadros e repassa os avisos. O que acontece ao tocar está nela. */
export function usePlayer(chart: Chart, { onEvent, section, onPlay, recording }: Options = {}) {
  const [speed, setSpeed] = useState(0.8)
  const [loop, setLoop] = useState(false)
  const [guide, setGuide] = useState(true)
  const [drums, setDrums] = useState(true)
  const [click, setClick] = useState(chart.drums === 'none')
  const mode = useStore((x) => x.judging)
  const cable = useStore((x) => x.cable)
  const setPref = useStore((x) => x.set)
  const setMode = useCallback((judging: Mode) => setPref({ judging }), [setPref])
  const guitar = useRef<GuitarHandle>(null)
  const event = useLatest(onEvent)
  const [session] = useState(() => new Session({
    engine: engine, input: mic, log: log, now: Date.now,
    inputName: () => useStore.getState().input.name,
    notices: {
      started: enterFullscreen, activity: touchActivity, mode: setMode,
      event: (i) => event.current?.(i),
      play: (notes) => guitar.current?.strum(notes),
      markMiss: (string, fret) => guitar.current?.markMiss(string, fret),
    },
  }, chart))
  const board = useSyncExternalStore(session.subscribe, session.read)
  const playing = board.playing

  useEffect(() => () => session.interrupt(), [session])
  // A guitarra no fone já fica com o som da música assim que ela abre.
  useEffect(() => monitor.play(chart.tone), [chart.tone])
  useEffect(() => session.change(chart, recording), [session, chart, recording])
  // Com a banda de verdade tocando, a do app só atrapalha, e o natural é a velocidade da música.
  const withRecording = !!recording
  const before = useRef(false)
  useEffect(() => {
    if (before.current === withRecording) return
    before.current = withRecording
    setSpeed(withRecording ? 1 : 0.8)
    setDrums(!withRecording)
    setGuide(!withRecording)
  }, [withRecording])
  // Em segundo plano o navegador segura os relógios e a banda atravessa: melhor parar.
  useEffect(() => {
    const hide = () => document.hidden && session.read().playing && session.rewind()
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [session])
  const volumes = useStore((x) => x.volumes)
  useEffect(() => engine.mix(playing ? volumes : undefined), [playing, volumes])
  useEffect(() => () => engine.mix(), [])
  useWakeLock(playing)
  const settings: PlaySettings = { mode: mode, cable: cable, speed: speed, loop: loop, guide: guide, drums: drums, click: click }
  useEffect(() => session.adjust(settings), [session, mode, cable, speed, loop, guide, drums, click]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!playing) return
    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      session.frame()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, session])

  // Com os ajustes desta tela, e não os que o efeito já entregou: quem muda a velocidade e larga em seguida espera a nova.
  const start = () => session.begin(settings, section)
  const tap = useCallback(() => session.hits(), [session])
  const seek = useCallback((beat: number) => session.seek(beat), [session])
  const toggle = () => (playing ? session.rewind() : void start())
  const at = SPEEDS.indexOf(speed)
  const step = (d: number) => {
    const s = SPEEDS[Math.min(SPEEDS.length - 1, Math.max(0, at + d))]
    setSpeed(s)
    session.changeSpeed(s)
  }
  usePlayKey({ tapping: playing && mode === 'tap', hits: tap, toggle: playing ? toggle : (onPlay ?? toggle) })

  const { marks, frets } = useGuitarView(chart, board.index)
  const hud: HudState = {
    chart, playing, preparing: board.preparing, count: board.countIn, tally: board.tally, crowd: board.crowd, marks, frets, guitar, frame: session.position, outcome: session.answer, answers: board.answers, seek,
    c: { toggle, speed, step, slowest: at === 0, fastest: at === SPEEDS.length - 1, mode, loop, setLoop, guide, setGuide, drums, setDrums, click, setClick },
  }
  return { hud, last: board.attempt, result: board.result, error: board.error, tap, start, setMode, setSpeed: (x: number) => setSpeed(x), stop: () => session.finish() }
}
