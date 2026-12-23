import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { TunerEar, type Reading } from '../audio/tuner-ear'
import { engine } from '../audio/engine'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { STANDARD, type Tuning } from '../music/tuning'
import { noteName, stringNumber, TUNING } from '../music/theory'
import { log } from '../log/log'
import { visibleTime } from '../log/visible-time'
import { recordTuned } from '../state/tuning'
import { useStore } from '../state/store'
import { Headstock, type HeadstockHandle } from './tuner/Headstock'
import { Glyph } from './Glyph'
import { useLatest, useWakeLock } from './hooks'
import { InputButton } from './InputPicker'
import { FullscreenButton } from './fullscreen'
import { useListen } from './useListen'

type Action = { text: string; act: () => void }
type Props = {
  onAllTuned?: () => void
  onLeave?: () => void
  skip: Action
  finish: Action
  strings?: Tuning
  /** Only check the six strings, tuning any that is off. */
  checkOnly?: boolean
}

/** What to do now, in a big line and a small one. */
function prompt(l: Reading, silent: boolean, strings: Tuning, checkOnly: boolean): string[] {
  const words = t.tuner.prompt
  const note = say.openStringName(strings, l.string)
  const name = say.string(l.string)
  if (l.phase === 'ready') return words.ready
  if (silent) return words.silent
  if (l.passed) return words.passed(name)
  if (l.ready !== null) return words.already(t.music.ordinal(stringNumber(l.ready)), name, note)
  if (l.cents === null) {
    if (l.phase !== 'check') return words.play(name, note)
    if (l.meter) return checkOnly ? words.off(name) : words.drifted(name)
    return checkOnly ? words.quickCheck(name) : words.check(name)
  }
  if (Math.abs(l.cents) > 250) return l.cents < 0 ? words.tooLow(name) : words.tooHigh(name)
  if (l.inTune || !l.meter) return words.hold(name, note)
  return l.cents < 0 ? words.tighten : words.loosen
}

/**
 * Guided tuner, the way Rocksmith does it: starts listening on its own, sticks to one string at a time, moves on when
 * the note settles and checks all six at the end.
 */
export function Tuner({ onAllTuned, onLeave, skip, finish, strings = STANDARD, checkOnly = false }: Props) {
  const [tuner] = useState(() => new TunerEar(strings, checkOnly))
  /** "Tune again" is no longer just a check. */
  const [onlyCheck, setOnlyCheck] = useState(checkOnly)
  const [l, setL] = useState<Reading>(() => tuner.state)
  const [error, setError] = useState('')
  const [silent, setSilent] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [awake, setAwake] = useState(true)
  const headstock = useRef<HeadstockHandle>(null)
  const cable = useStore((s) => s.cable)
  const device = useStore((s) => s.input)

  useEffect(() => {
    const t0 = visibleTime()
    return () => log.add({ type: 'tool', name: 'tuner', ms: visibleTime() - t0 })
  }, [])

  // Another input, or another attempt, starts counting the silence from zero.
  const silence = useRef({ sound: 0, since: 0 })
  useEffect(() => {
    silence.current = { sound: 0, since: 0 }
    setError('')
    setSilent(false)
  }, [attempt, device])
  const isOpen = useListen(true, (f) => {
    const s = silence.current
    s.since ||= f.at
    if (f.level > 0.0012) s.sound = f.at
    setSilent(f.at - Math.max(s.sound, s.since) > 7)
    headstock.current?.sound(Math.min(1, Math.sqrt(f.level) * 3))
    const before = tuner.state
    const n = tuner.hear(f)
    if (n.phase !== before.phase || n.string !== before.string || n.cents !== before.cents || n.sounding !== before.sounding || n.held !== before.held || n.meter !== before.meter || n.passed !== before.passed || n.ready !== before.ready) setL(n)
    // Through the microphone the app would hear its own signal.
    if (cable && n.passed && !before.passed) engine.jingle('hit')
    if (n.phase === 'ready' && before.phase !== 'ready') {
      if (cable) engine.jingle('hit')
      recordTuned(strings)
      onAllTuned?.()
    }
  }, setError, { input: device, attempt })
  // Opened without a click, the input stays silent until the person touches the screen.
  useLayoutEffect(() => {
    if (!isOpen) return
    const check = () => setAwake(engine.ctx?.state === 'running')
    check()
    engine.ctx?.addEventListener('statechange', check)
    return () => engine.ctx?.removeEventListener('statechange', check)
  }, [isOpen])

  const input = error ? 'error' : !isOpen ? 'opening' : awake ? 'listening' : 'asleep'
  useWakeLock(input === 'listening')

  const pick = (string: number) => {
    tuner.pick((string + 6) % 6)
    setOnlyCheck(false)
    setL(tuner.state)
  }
  const listen = () => {
    if (!cable) tuner.ignoreUntil(engine.start().currentTime + 2.6)
    engine.pluck(l.string, strings[l.string] - TUNING[l.string], { tone: 'clean', vel: 0.8, dur: 2 })
    setL(tuner.state)
  }
  const keysRef = useLatest((e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, select, textarea, dialog')) return
    if (e.key === 'ArrowRight') pick(l.string + 1)
    else if (e.key === 'ArrowLeft') pick(l.string - 1)
    else if (e.key === 'Escape') onLeave?.()
    else if (e.code === 'Space' && !(e.target as HTMLElement).closest('button, a')) {
      e.preventDefault()
      listen()
    }
  })
  useEffect(() => {
    const f = (e: KeyboardEvent) => keysRef.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [keysRef])

  const readyCount = l.done.filter(Boolean).length + (l.passed && !l.done[l.string] ? 1 : 0)
  const [big, small] = prompt(l, silent && input === 'listening', strings, onlyCheck)
  const cents = l.cents === null ? null : Math.round(l.cents)
  const words = t.tuner
  return (
    <div className="tuner">
      <Headstock ref={headstock} l={l} strings={strings} onString={pick} />
      {onLeave && <button className="round tuner-leave" onClick={onLeave} aria-label={t.common.back}><Glyph name="back" /></button>}
      <div hidden={l.phase === 'ready'} className={`tuner-prompt ${l.passed || (l.inTune && l.sounding) ? 'right' : ''}`}>
        {/* Only the instruction is read aloud: the number changes too fast. */}
        <strong aria-live="polite">{input === 'listening' ? big : input === 'error' ? words.notListening : words.opening.title}</strong>
        <span>{input === 'listening' ? small : input === 'error' ? error : words.opening.text}</span>
        <small><b>{l.phase === 'tune' ? words.tuned(readyCount) : words.checked(readyCount)}</b> {say.tuningName(strings)}, A440</small>
        <span className="sr">{cents === null ? '' : words.cents(noteName(strings[l.string]), cents)}</span>
      </div>
      <div className="tuner-bar">
        <div data-needs="device"><InputButton listening={input === 'listening'} switchable /></div>
        <button className="pill" onClick={listen}><Glyph name="sound" size={20} /> {words.hearNote}</button>
        {l.phase !== 'ready' && <button className="pill" onClick={skip.act}>{skip.text}</button>}
        <span className="tuner-keys only-mouse">{words.keys}</span>
        <FullscreenButton />
      </div>
      {(input === 'error' || input === 'asleep') && (
        <div className="tuner-notice" role="alert">
          <h2>{input === 'error' ? words.error : words.asleep.title}</h2>
          <p>{input === 'error' ? error : words.asleep.text}</p>
          <button className="btn btn-big" autoFocus onClick={() => (input === 'error' ? setAttempt(attempt + 1) : void engine.start())}>{input === 'error' ? t.common.tryAgain : words.asleep.start}</button>
        </div>
      )}
      {l.phase === 'ready' && (
        <div className="tuner-notice ready" role="status">
          <h2>{words.prompt.ready[0]}</h2>
          <div className="row">
            <button className="btn btn-big" autoFocus onClick={finish.act}>{finish.text}</button>
            <button className="btn btn-big btn-line" onClick={() => { tuner.restart(); setOnlyCheck(false); setL(tuner.state) }}>{words.again}</button>
          </div>
        </div>
      )}
    </div>
  )
}
