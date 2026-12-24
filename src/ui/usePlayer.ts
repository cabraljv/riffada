import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { engine } from '../audio/engine'
import { mic } from '../audio/mic'
import { monitor } from '../audio/monitor'
import { log } from '../log/log'
import type { Chart } from '../music/chart'
import { useStore } from '../state/store'
import { Session, type PlaySettings, type PlayableRecording } from '../play/session'
import type { GuitarHandle } from './Guitar3D'
import * as content from './content'
import { touchActivity, useLatest, useWakeLock } from './hooks'
import type { HudState } from './hud/types'
import { enterFullscreen } from './fullscreen'
import { useJudging } from './useJudging'
import { usePlayKey } from './usePlayKey'
import { useGuitarView } from './useGuitarView'

const SPEEDS = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25]

type Options = {
  onEvent?: (index: number) => void
  /** Bars [from, to) of the song, when the chart is only a piece of it. */
  section?: [number, number]
  /** Changes what the space bar does with the song stopped, for screens that run the laps themselves. */
  onPlay?: () => void
  /** Plays along with it. The chart has to bring the `beatTimes` of the same recording. */
  recording?: PlayableRecording
  /** It is an exercise, whose choice of who judges is separate from the one for songs. */
  practice?: boolean
}

/** Connects a Session to the screen: keeps the settings, counts the frames and passes the notices on. What happens while playing lives there. */
export function usePlayer(chart: Chart, { onEvent, section, onPlay, recording, practice }: Options = {}) {
  const [speed, setSpeed] = useState(0.8)
  const [loop, setLoop] = useState(false)
  const [guide, setGuide] = useState(true)
  const [drums, setDrums] = useState(true)
  const [click, setClick] = useState(chart.drums === 'none')
  const [mode, setMode] = useJudging(practice ? 'practice' : 'song')
  const cable = useStore((x) => x.cable)
  const guitar = useRef<GuitarHandle>(null)
  const event = useLatest(onEvent)
  const [session] = useState(() => new Session({
    engine, input: mic, log, now: Date.now,
    inputName: () => useStore.getState().input.name,
    notices: {
      started: enterFullscreen, activity: touchActivity,
      event: (i) => event.current?.(i),
      play: (notes) => guitar.current?.strum(notes),
      markMiss: (string, fret) => guitar.current?.markMiss(string, fret),
    },
  }, chart))
  const board = useSyncExternalStore(session.subscribe, session.read)
  const playing = board.playing

  useEffect(() => () => session.interrupt(), [session])
  // The guitar in the headphones takes on the sound of the song as soon as it opens.
  useEffect(() => monitor.play(chart.tone), [chart.tone])
  useEffect(() => session.change(chart, recording), [session, chart, recording])
  // With the real band playing, the app's one only gets in the way, and the natural speed is that of the song.
  const withRecording = !!recording
  const before = useRef(false)
  useEffect(() => {
    if (before.current === withRecording) return
    before.current = withRecording
    setSpeed(withRecording ? 1 : 0.8)
    setDrums(!withRecording)
    setGuide(!withRecording)
  }, [withRecording])
  // In the background the browser holds the timers back and the band falls out of time: better to stop.
  useEffect(() => {
    const hide = () => document.hidden && session.read().playing && session.rewind()
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [session])
  const volumes = useStore((x) => x.volumes)
  useEffect(() => engine.mix(playing ? volumes : undefined), [playing, volumes])
  useEffect(() => () => engine.mix(), [])
  useWakeLock(playing)
  const settings: PlaySettings = { mode, cable, speed, loop, guide, drums, click }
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

  // With the settings of this screen, not the ones the effect already delivered: whoever changes the speed and starts right away expects the new one.
  const start = (as = mode) => session.begin({ ...settings, mode: as }, section)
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
  return { hud, last: board.attempt, result: board.result, error: board.error ? content.problem(board.error) : '', missing: board.error?.t === 'recording' ? 'recording' as const : 'input' as const, tap, start, setMode, setSpeed: (x: number) => setSpeed(x), stop: () => session.finish() }
}
