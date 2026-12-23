import { useEffect, useMemo, useRef, useState } from 'react'
import { ChordEar } from '../audio/chord-ear'
import { engine } from '../audio/engine'
import { drillKey } from '../data/exercises'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { chordNotes } from '../music/chart'
import { log } from '../log/log'
import { useStore } from '../state/store'
import { ChordDiagram } from './ChordDiagram'
import { FingerList } from './FingerList'
import { Glyph } from './Glyph'
import { chordMarks, fretRange, Guitar3D, type GuitarHandle } from './Guitar3D'
import { useLatest } from './hooks'
import { InputButton } from './InputPicker'
import { useRoundClock } from './practice/round'
import { useListen, useListenPref } from './useListen'

export const changeKey = (a: string, b: string) => [a, b].sort().join(' / ')

/** One minute changing between two chords. Counts by tapping, or by itself through the microphone. */
export function ChangeDrill({ pair, seconds = 60, goal, tip, onDone }: { pair: [string, string]; seconds?: number; goal: number; tip: string; onDone: (score: number) => void }) {
  const x = t.lesson.change
  const [a, b] = pair
  const key = changeKey(a, b)
  const best = useStore((s) => s.changes[key] ?? 0)
  const record = useStore((s) => s.recordChange)
  const practiced = useStore((s) => s.practiced)
  const saveAttempt = useStore((s) => s.logAttempt)
  const [state, setState] = useState<'ready' | 'running' | 'end'>('ready')
  const [count, setCount] = useState(0)
  const [useMic, setUseMic] = useListenPref()
  const [ear] = useState(() => new ChordEar())
  const [prize, setPrize] = useState<{ isRecord: boolean; fans: number } | null>(null)
  const [error, setError] = useState('')
  const guitar = useRef<GuitarHandle>(null)
  const times = useRef<number[]>([])
  const now = count % 2 === 0 ? a : b
  const other = now === a ? b : a
  const marks = useMemo(() => ({ ...chordMarks(now), next: chordNotes(other).filter((n) => n.fret > 0) }), [now, other])
  const frets = useMemo(() => {
    const r = fretRange([...chordNotes(a), ...chordNotes(b)])
    return (r[1] <= 4 ? [1, 4] : r) as [number, number]
  }, [a, b])

  const listening = useListen(state === 'running' && useMic, (f) => {
    if (ear.feed(f, ref.current.now, [])?.ok) ref.current.change()
  }, (msg) => {
    setError(msg)
    setState('ready')
  })
  // The minute only runs with the input open: the permission prompt does not eat into it.
  const running = state === 'running' && (!useMic || listening)

  const change = () => {
    if (!running) return
    guitar.current?.strum(chordNotes(now), !useMic)
    times.current.push(Math.round(performance.now()))
    setCount((c) => c + 1)
  }
  const ref = useLatest({ change, now, count })

  const finish = () => {
    const n = ref.current.count
    setState('end')
    const clean = n >= goal * 0.7
    practiced(a, clean)
    practiced(b, clean)
    const at = times.current
    log.add({ type: 'change', from: a, to: b, how: useMic ? 'heard' : 'tap', changes: n, seconds: seconds, gaps: at.slice(1).map((ms, k) => ms - at[k]) })
    if (n > 0) saveAttempt(drillKey('changes', key), { v: Math.round((n * 60) / seconds), judgedBy: useMic ? 'mic' : 'free' }, false)
    setPrize(record(key, n))
  }
  const left = useRoundClock(running, seconds, finish, () => {
    setError(x.leftScreen)
    setState('ready')
  })

  // One click per second gives the pulse; when listening to the guitar it would get in the way.
  useEffect(() => {
    if (!running || useMic) return
    let click = Math.ceil(engine.now)
    const id = setInterval(() => {
      while (click < engine.now + 0.2) engine.click(click++, false)
    }, 100)
    return () => clearInterval(id)
  }, [running, useMic])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || state !== 'running') return
      e.preventDefault()
      ref.current.change()
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && state === 'running') e.preventDefault()
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
    }
  }, [state, ref])

  const begin = () => {
    engine.start()
    setError('')
    times.current = []
    setCount(0)
    ear.reset()
    setPrize(null)
    setState('running')
  }

  return (
    <div className="lesson-split">
      <div className="lesson-stage">
        <Guitar3D ref={guitar} marks={marks} frets={frets} hold label={x.label(say.chord(a), say.chord(b), say.chord(now))} />
      </div>
      <div className="lesson-side drill">
        <h2>{x.title(say.chord(a), say.chord(b))}</h2>
        <div className="drill-pair">
          {[a, b].map((c) => <div key={c} className={state === 'running' && now === c ? 'now' : ''}><ChordDiagram name={c} width={104} /><strong>{say.chord(c)}</strong></div>)}
        </div>
        {state !== 'end' && <FingerList marks={marks} open={false} />}
        {state === 'end' && prize ? (
          <div className="player-result" role="status">
            <h3>{x.result(count, seconds)}</h3>
            <p>{prize.isRecord ? x.newRecord : x.record(best)} {count >= goal ? x.goalReached : x.goalWaits(goal)} {x.fans(prize.fans)}</p>
            <div className="row">
              <button className="btn btn-line" onClick={begin}><Glyph name="repeat" /> {x.again}</button>
              <button className="btn" onClick={() => onDone(Math.min(1, 0.4 + (0.6 * count) / goal))}>{t.common.continue}</button>
            </div>
          </div>
        ) : state === 'running' ? (
          <>
            <div className="drill-score"><strong>{count}</strong><span>{running ? x.seconds(Math.ceil(left)) : x.opening}</span></div>
            <div className="meter"><i style={{ transform: `scaleX(${left / seconds})` }} /></div>
            {useMic ? <p className="hint">{x.play(say.chord(now))}</p> : <button className="tap-pad" onPointerDown={change} onKeyDown={(e) => { if (e.key === 'Enter') change() }}>{x.changed(say.chord(other))}</button>}
          </>
        ) : (
          <>
            <p className="tip">{tip}</p>
            <p>{x.how(goal)}{best > 0 && ` ${x.bestSoFar(best)}`}</p>
            <label data-needs="device" className="switch"><input type="checkbox" checked={useMic} onChange={(e) => setUseMic(e.target.checked)} /> {x.listen}</label>
            {useMic && <InputButton listening={false} />}
            <button className="btn" onClick={begin}>{x.start}</button>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </div>
  )
}
