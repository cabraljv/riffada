import { useEffect, useRef, useState } from 'react'
import { engine } from '../../audio/engine'
import { chartOf, drillKey, type LadderExercise } from '../../data/exercises'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { uniqueChords } from '../../music/chart'
import { BPM_MAX, BPM_MIN, misses, MAX_MISSES, wasClean, judgeOf, bestLap, newLadder, STEP, climb, type Ladder } from '../../music/ladder'
import { nextGoal, startingBpm, type Feat } from '../../music/history'
import { log } from '../../log/log'
import { useStore } from '../../state/store'
import { AmpButton } from '../Amp'
import { Glyph } from '../Glyph'
import { Stage } from '../hud/Stage'
import type { JudgedBy, Mode } from '../../types/mode'
import { InputButton } from '../InputPicker'
import { Picks } from '../Patch'
import { useJudging } from '../useJudging'
import { usePlayer } from '../usePlayer'
import { JudgePicker, RoundEnd, Prep } from './frame'
import { useSaveRound } from './round'

const EMPTY_LIST: never[] = []

/** Speed ladder: the same passage in a loop, and each clean lap goes up 5 bpm. */
export function LadderDrill({ e, variant, onLeave }: { e: LadderExercise; variant?: string; onLeave: () => void }) {
  const chart = chartOf(e, variant)
  const key = drillKey(e.id, variant)
  const [mode] = useJudging('practice')
  const cable = useStore((s) => s.cable)
  const list = useStore((s) => s.drills[key]) ?? EMPTY_LIST
  const saveRound = useSaveRound(e, variant)
  const practiced = useStore((s) => s.practiced)
  const check = useStore((s) => s.checkSetlist)
  const [phase, setPhase] = useState<'before' | 'rising' | 'end'>('before')
  const [startAt, setStartAt] = useState<number | null>(null)
  const [s, setS] = useState<Ladder>(() => newLadder(e.measure.start))
  const [queue, setQueue] = useState(false)
  const [silent, setSilent] = useState(false)
  const [end, setEnd] = useState<{ v: number; judgedBy: JudgedBy; feat: Feat; fans: number; atTop: boolean; hits?: [number, number] } | null>(null)
  const yes = useRef<HTMLButtonElement>(null)
  const rungs = useRef<HTMLOListElement>(null)

  const ceiling = mode === 'mic' ? e.hear : BPM_MAX
  const from = Math.min(ceiling, startAt ?? startingBpm(e.measure, list, mode))
  const go = () => {
    if (phase !== 'rising') return
    setSilent(false)
    setQueue(true)
  }
  const { hud, last: attempt, result, error, tap, start, setMode, setSpeed } = usePlayer(chart, { onPlay: go, practice: true })
  const { playing, tally, c } = hud
  const speed = s.bpm / chart.bpm
  useEffect(() => setSpeed(speed), [speed]) // eslint-disable-line react-hooks/exhaustive-deps

  // It only sets off once the new speed has reached the player.
  useEffect(() => {
    if (!queue || c.speed !== speed) return
    setQueue(false)
    void start()
  }, [queue, c.speed, speed]) // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (x: Ladder, atTop = false) => {
    const best = bestLap(x.laps)
    const judgedBy = judgeOf(x.laps)
    const tallied = best?.hits ?? x.laps[x.laps.length - 1].hits
    const r = saveRound({ v: best?.bpm ?? 0, judgedBy, ...(tallied ? { hits: tallied } : {}) })
    if (best) uniqueChords(chart).forEach((n) => practiced(n, true))
    check(e.id)
    if (best) engine.jingle('victory')
    setEnd({ v: best?.bpm ?? 0, judgedBy, ...r, atTop, hits: tallied })
    setPhase('end')
  }
  const lap = (clear: boolean, judgedBy: Mode, tallied?: [number, number]) => {
    const next = climb(s, { clear, judgedBy, ...(tallied ? { hits: tallied } : {}) }, judgedBy === 'mic' ? e.hear : BPM_MAX)
    setS(next)
    if (next.over) finish(next, misses(next.laps) < MAX_MISSES)
    else setQueue(true)
  }

  // End of a lap judged by the app: it decides by itself and moves on.
  useEffect(() => {
    if (!result || phase !== 'rising') return
    if (result.score === null) return void yes.current?.focus()
    if (result.silent) return setSilent(true)
    // A clean lap is really clean: a failing string does not count as right here.
    const ok = tally.perfect + tally.good - tally.partial
    const all = tally.perfect + tally.good + tally.miss
    lap(wasClean(ok, all), mode, [ok, all])
  }, [result]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // Without braces, what scrollTo returns would become the cleanup of the effect.
    rungs.current?.scrollTo({ left: 1e5 })
  }, [s.laps.length])

  const begin = (bpm = from) => {
    setS(newLadder(bpm))
    setEnd(null)
    setSilent(false)
    setPhase('rising')
    setQueue(true)
  }
  const markLap = (clear: boolean) => {
    log.add({ type: 'self-rating', tid: attempt, target: 'lap', score: clear ? 1 : 0 })
    lap(clear, 'free')
  }
  const quit = () => {
    if (playing) c.toggle()
    setQueue(false)
    if (s.laps.length) finish(s)
    else setPhase('before')
  }

  const p = t.practice.ladder
  if (phase === 'before' || (phase === 'end' && !end)) return (
    <Prep e={e} list={list} judgedBy={mode}>
      <JudgePicker judgedBy={mode} options={['mic', 'tap', 'free']} onChange={(j) => { setMode(j as Mode); setStartAt(null) }} />
      <div className="start-at">
        <div className="stepper" role="group" aria-label={p.firstSpeed}>
          <button onClick={() => setStartAt(Math.max(BPM_MIN, from - STEP))} disabled={from <= BPM_MIN} aria-label={p.slower}><Glyph name="minus" /></button>
          <span><strong>{from}</strong><small>bpm</small></span>
          <button onClick={() => setStartAt(Math.min(ceiling, from + STEP))} disabled={from >= ceiling} aria-label={p.faster}><Glyph name="plus" /></button>
        </div>
        <button className="btn btn-big" onClick={() => begin()}><Glyph name="play" /> {p.start}</button>
      </div>
      <p className="muted">
        {p.rules(STEP)} {p.judge[mode]}
      </p>
    </Prep>
  )

  if (phase === 'end' && end) {
    const next = nextGoal(e.measure, list, end.judgedBy)
    const text = [
      !end.v ? p.noneClean : end.hits && p.hits(...end.hits, end.judgedBy === 'tap'),
      end.atTop && end.judgedBy === 'mic' ? p.top(e.hear) : end.v > 0 && (next.v === end.v + STEP ? p.next(next.v) : say.goal(next)),
    ].filter(Boolean).join(' ')
    return (
      <RoundEnd e={e} list={list} judgedBy={end.judgedBy} feat={end.feat} fans={end.fans}
        title={p.result(end.v)} text={text}>
        <div className="row">
          <button className="btn" autoFocus onClick={() => begin(Math.min(ceiling, startingBpm(e.measure, list, mode)))}><Glyph name="repeat" /> {p.again}</button>
          <button className="btn btn-line" onClick={() => { setStartAt(null); setPhase('before') }}>{t.practice.round.adjust}</button>
          <button className="btn btn-line" onClick={onLeave}>{t.practice.tool.toPractice}</button>
        </div>
      </RoundEnd>
    )
  }

  const last = s.laps[s.laps.length - 1]
  const ask = !!result && result.score === null
  const paused = !playing && !queue && !ask && (silent || !result)
  const says = silent ? (mode === 'mic' ? p.silentMic : p.silentTap)
    : !last ? p.starting(s.bpm, STEP)
    : p.lap(last.clear, last.hits, s.bpm)
  return (
    <div className="ladder">
      <div className="ladder-head">
        <ol className="rungs" ref={rungs} aria-label={p.laps}>
          {s.laps.map((v, i) => <li key={i} className={v.clear ? 'ok' : 'no'}><Glyph name={v.clear ? 'check' : 'close'} size={15} />{v.bpm}<span className="sr"> {v.clear ? p.lapClean : p.lapMissed}</span></li>)}
          <li key="now" className="now" aria-current="step">{s.bpm}</li>
        </ol>
        <span className="lives" title={p.lives}><Picks n={MAX_MISSES - misses(s.laps)} size={24} /></span>
      </div>
      {error ? <p className="ladder-says no" role="alert">{error}</p>
        : <p className={`ladder-says ${last && !silent ? (last.clear ? 'ok' : 'no') : ''}`} aria-live="polite">{says}</p>}
      <Stage canGuide={mode !== 'mic' || cable} input={<>{mode === 'mic' && <InputButton listening={playing} />}<AmpButton /></>}
        s={{ ...hud, c: { ...c, toggle: playing ? c.toggle : go, step: (d) => setS({ ...s, bpm: Math.min(ceiling, Math.max(BPM_MIN, s.bpm + d * STEP)) }), slowest: playing || s.bpm <= BPM_MIN, fastest: playing || s.bpm >= ceiling, loop: false, setLoop: () => {} } }} />
      {mode === 'tap' && playing && <button className="tap-pad" onPointerDown={tap}>{p.tap}<span className="only-mouse">{p.orSpace}</span></button>}
      {ask && (
        <div className="ladder-ask" role="group" aria-label={p.askSpoken(s.bpm)}>
          <h2>{p.ask(s.bpm)}</h2>
          <div className="row">
            <button ref={yes} className="btn" onClick={() => markLap(true)}><Glyph name="check" /> {p.yes}</button>
            <button className="btn btn-line" onClick={() => markLap(false)}><Glyph name="close" /> {p.no}</button>
          </div>
        </div>
      )}
      <div className="row">
        {paused && <button className="btn" onClick={go}><Glyph name="play" /> {p.resume(s.bpm)}</button>}
        <button className="btn btn-line" onClick={quit}>{s.laps.length ? p.finish : t.common.cancel}</button>
      </div>
    </div>
  )
}
