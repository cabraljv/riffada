import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import type { Outcome } from '../../audio/judge'
import { t } from '../../i18n'
import { useStore } from '../../state/store'
import * as content from '../content'
import { FingerList } from '../FingerList'
import { Glyph } from '../Glyph'
import { Guitar3D } from '../Guitar3D'
import { useMedia } from '../hooks'
import { Icon } from '../Icon'
import { FullscreenButton } from '../fullscreen'
import { HighwayButton } from './HighwaySettings'
import { Timeline } from './Timeline'
import { Highway } from './highway/Highway'
import { VolumesButton } from './Volumes'
import { FIRE_STREAK, multiplier, type HudState } from './types'

/** What happened to the last note, in two lines. */
function Feedback({ s }: { s: HudState }) {
  const [last, setLast] = useState<{ i: number; o: Outcome } | null>(null)
  const { outcome, chart } = s
  useEffect(() => outcome.on((i, o) => setLast(o ? { i, o } : null)), [outcome])
  const event = last && chart.events[last.i]
  if (!last || !event) return null
  const { title, text } = content.explain(last.o, event, s.c.mode === 'tap')
  return <div className={`feedback ${last.o.v}`} aria-live="off"><strong key={last.i}>{title}</strong><span>{text}</span></div>
}

const Pill = ({ on, set, off, children }: { on: boolean; set: (v: boolean) => void; off?: boolean; children: ReactNode }) => (
  <button className="pill" aria-pressed={on} disabled={off} onClick={() => set(!on)}>{children}</button>
)

/**
 * The screen for playing: the guitar on top, the highway of six strings in the middle,
 * the crowd on one side, the multiplier on the other and the controls at the bottom.
 */
export function Stage({ s, input, canGuide, timeline, recording }: { s: HudState; input: ReactNode; canGuide: boolean; /** Shows the timeline; `from` is the first bar. */ timeline?: { from: number }; /** Turns the recording of the song on and off. */ recording?: { on: boolean; set: (v: boolean) => void } }) {
  const { c, tally, playing } = s
  const x = multiplier(tally.combo)
  const scored = c.mode !== 'free'
  const { direction, effects } = useStore((x) => x.highway)
  const fire = effects && playing && tally.perfectStreak >= FIRE_STREAK
  const wide = useMedia('(min-width: 1000px)')
  const { sounds, stage: words } = t.player
  const pills = (
    <>
      {recording && <Pill on={recording.on} set={recording.set} off={playing}>{sounds.recording}</Pill>}
      <Pill on={c.click} set={c.setClick}>{sounds.click}</Pill>
      <Pill on={c.drums} set={c.setDrums}>{sounds.drums}</Pill>
      <Pill on={c.guide && canGuide} set={c.setGuide} off={!canGuide}>{sounds.guide}</Pill>
      <Pill on={c.loop && !scored} set={c.setLoop} off={playing || scored}>{words.repeat}</Pill>
    </>
  )
  return (
    <div className={`stage-view ${direction === 'horizontal' ? 'horizontal-mode' : ''} ${fire ? 'on-fire' : ''}`}>
      <div className="stage-view-guitar">
        <Guitar3D ref={s.guitar} marks={s.marks} frets={s.frets} hold views={!playing} label={words.guitar} />
      </div>
      <div className="stage-view-lane">
        <Highway s={s} />
        {s.preparing && <strong className="preparing" role="status">{words.preparing}</strong>}
        {s.count > 0 && <strong key={s.count} className="count-in" aria-hidden>{s.count}</strong>}
      </div>
      <div className="stage-view-score">
        <FingerList marks={s.marks} />
        {scored && (
          <>
            <div className="stage-view-crowd" aria-hidden>
              <Icon name="horns" size={76} />
              <div className="crowd-bar"><i style={{ '--mood': s.crowd, background: s.crowd > 0.66 ? 'var(--green)' : s.crowd > 0.33 ? 'var(--sulfur)' : 'var(--blood)' } as CSSProperties} /></div>
              <span>{words.crowd}</span>
            </div>
            <div className="stage-view-combo" aria-hidden>
              <strong key={x} className={`x${x}`}>{x}x</strong>
              <div className="combo-dots">{Array.from({ length: 10 }, (_, i) => <i key={i} className={x === 4 || i < tally.combo % 10 ? 'on' : ''} />)}</div>
              <span>{fire ? words.onFire : words.combo(tally.combo)}</span>
              <Feedback s={s} />
            </div>
          </>
        )}
      </div>
      <div className="stage-view-bar">
        {timeline && <Timeline s={s} from={timeline.from} />}
        <button className="play" onClick={c.toggle} aria-label={playing ? t.common.stop : t.common.play}><Glyph name={playing ? 'stop' : 'play'} size={26} /></button>
        <div className="stepper" role="group" aria-label={words.speed}>
          <button onClick={() => c.step(-1)} disabled={c.slowest} aria-label={words.slower}><Glyph name="minus" /></button>
          <span><strong>{Math.round(c.speed * 100)}%</strong><small>{Math.round(s.chart.bpm * c.speed)} bpm</small></span>
          <button onClick={() => c.step(1)} disabled={c.fastest} aria-label={words.faster}><Glyph name="plus" /></button>
        </div>
        {wide ? <div className="pills">{pills}</div> : <details className="stage-view-more"><summary>{words.settings}</summary><div className="pills">{pills}</div></details>}
        <VolumesButton recording={recording?.on} guide={c.guide && canGuide} drums={c.drums} click={c.click} />
        <HighwayButton />
        <div className="stage-view-input">{input}</div>
        <FullscreenButton />
      </div>
    </div>
  )
}
