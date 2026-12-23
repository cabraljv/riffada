import { useMemo, useState, type ReactNode } from 'react'
import { t } from '../i18n'
import { sliceChart, type Chart } from '../music/chart'
import { log } from '../log/log'
import { useStore } from '../state/store'
import { AmpButton } from './Amp'
import { Glyph } from './Glyph'
import type { Recording } from '../audio/recording'
import { Stage } from './hud/Stage'
import type { Mode } from '../types/mode'
import { InputButton } from './InputPicker'
import { usePlayer } from './usePlayer'

/** What each answer to "how did it go?" is worth. */
const FEEL = [['stuck', 0.4], ['close', 0.7], ['clean', 1]] as const
const MODES: Mode[] = ['free', 'tap', 'mic']
/** The recording and the button that turns it on and off. When off, `sound` is missing and the chart is the one for the app's band. */
export type WithRecording = { sound?: Recording; on: boolean; set: (v: boolean) => void }
type Props = { chart: Chart; onDone: (score: number, how: { mode: Mode; bpm: number; hits?: [number, number] }) => void; onEvent?: (index: number) => void; /** Timeline to go to any point. */ timeline?: boolean; recording?: WithRecording; children?: ReactNode }

/** Plays a chart on the Stage, scores it and, at the end, offers to practice only the part that went wrong. */
export function Player({ chart: full, onDone, onEvent, timeline, recording, children }: Props) {
  const [piece, setPiece] = useState<{ from: number; to: number; of: Chart } | null>(null)
  const part = piece?.of === full ? piece : null
  const chart = useMemo(() => (part ? sliceChart(full, part.from, part.to) : full), [full, part])
  const cable = useStore((s) => s.cable)
  const { hud, last, result, error, tap, start, setMode, setSpeed, stop } = usePlayer(chart, { ...(part ? { section: [part.from, part.to] } : { onEvent }), recording: recording?.sound })
  const { tally, playing, c } = hud
  const { piece: pieceWords, result: words } = t.player
  const input = <>{c.mode === 'mic' && <InputButton listening={playing} />}<AmpButton /></>
  const again = <button className="link" onClick={() => void start()}><Glyph name="repeat" size={18} /> {words.again}</button>
  const spot = result?.spot
  const done = (score: number) => onDone(score, { mode: c.mode, bpm: Math.round(chart.bpm * c.speed), ...(result?.score == null ? {} : { hits: [tally.perfect + tally.good, tally.perfect + tally.good + tally.miss] as [number, number] }) })
  return (
    <div className={`player ${playing ? 'playing' : ''}`}>
      {!playing && !result && (
        <div className="segmented" role="radiogroup" aria-label={t.player.modes.label}>
          {MODES.map((m) => <button key={m} data-needs={m === 'mic' ? 'device' : undefined} role="radio" aria-checked={c.mode === m} onClick={() => setMode(m)}>{t.player.modes[m]}</button>)}
        </div>
      )}
      {part && <p className="piece">{pieceWords.only(part.from + 1, part.to)} <button className="link" onClick={() => setPiece(null)}>{pieceWords.whole}</button></p>}
      <Stage s={hud} input={input} canGuide={c.mode !== 'mic' || cable} timeline={timeline ? { from: part?.from ?? 0 } : undefined} recording={recording} />
      {playing && c.mode === 'tap' && <button className="tap-pad" onPointerDown={tap}>{t.player.tapPad.text}<span className="only-mouse">{t.player.tapPad.mouse}</span></button>}
      {result && (
        <div className="player-result" role="status">
          {result.silent ? (
            <>
              <h3>{words.silent.title}</h3>
              <p>{c.mode === 'mic' ? words.silent.mic : words.silent.tap}</p>
              <div className="row">{c.mode === 'mic' && <InputButton listening={false} />}<button className="btn" onClick={() => void start()}>{t.common.tryAgain}</button></div>
            </>
          ) : result.score === null ? (
            <>
              <h3>{words.how.title}</h3>
              <p>{words.how.text}</p>
              <div className="row">
                {FEEL.map(([feel, score]) => <button key={feel} className="btn btn-line" onClick={() => { log.add({ type: 'self-rating', tid: last, target: 'play', score }); done(score) }}>{words.how[feel]}</button>)}
              </div>
              {again}
            </>
          ) : (
            <>
              <h3>{result.score >= 0.85 ? words.great : result.score >= 0.55 ? words.good : words.slowDown}</h3>
              <p>{words.summary({ pct: Math.round(result.score * 100), perfect: tally.perfect, almost: tally.good - tally.partial, partial: tally.partial, miss: tally.miss, best: tally.best, skipped: result.skipped ?? 0 })}</p>
              <div className="row">
                {part ? <button className="btn" onClick={() => setPiece(null)}>{pieceWords.whole}</button> : <button className="btn" onClick={() => done(result.score!)}>{t.common.continue}</button>}
                {!part && spot && (
                  <button className="btn btn-line" onClick={() => { setSpeed(0.6); setPiece({ ...spot, of: full }) }}>{pieceWords.practice(spot.from + 1, spot.to)}</button>
                )}
              </div>
              {!part && spot && <p className="muted">{pieceWords.why(spot.misses)}</p>}
              {again}
            </>
          )}
        </div>
      )}
      {playing && c.loop && c.mode === 'free' && <button className="btn btn-line self-center player-stop" onClick={stop}>{t.player.finished}</button>}
      {error && <p className="error" role="alert">{error}</p>}
      {children}
    </div>
  )
}
