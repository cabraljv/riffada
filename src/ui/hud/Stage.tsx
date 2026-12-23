import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { explain, type Outcome } from '../../audio/judge'
import { useStore } from '../../state/store'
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

/** O que aconteceu com a última nota, em duas linhas. */
function Feedback({ s }: { s: HudState }) {
  const [last, setLast] = useState<{ i: number; o: Outcome } | null>(null)
  const { outcome, chart } = s
  useEffect(() => outcome.on((i, o) => setLast(o ? { i, o } : null)), [outcome])
  const event = last && chart.events[last.i]
  if (!last || !event) return null
  const { title, text } = explain(last.o, event, s.c.mode === 'tap')
  return <div className={`feedback ${last.o.v}`} aria-live="off"><strong key={last.i}>{title}</strong><span>{text}</span></div>
}

const Pill = ({ on, set, off, children }: { on: boolean; set: (v: boolean) => void; off?: boolean; children: ReactNode }) => (
  <button className="pill" aria-pressed={on} disabled={off} onClick={() => set(!on)}>{children}</button>
)

/**
 * Tela de tocar: a guitarra em cima, a pista de seis cordas no meio,
 * o público de um lado, o multiplicador do outro e os controles embaixo.
 */
export function Stage({ s, input, canGuide, timeline, recording }: { s: HudState; input: ReactNode; canGuide: boolean; /** Mostra a linha do tempo; `de` é o primeiro compasso. */ timeline?: { from: number }; /** Liga e desliga a gravação da música. */ recording?: { on: boolean; set: (v: boolean) => void } }) {
  const { c, tally, playing } = s
  const x = multiplier(tally.combo)
  const scored = c.mode !== 'free'
  const { direction, effects } = useStore((x) => x.highway)
  const fire = effects && playing && tally.perfectStreak >= FIRE_STREAK
  const wide = useMedia('(min-width: 1000px)')
  const pills = (
    <>
      {recording && <Pill on={recording.on} set={recording.set} off={playing}>Gravação</Pill>}
      <Pill on={c.click} set={c.setClick}>Metrônomo</Pill>
      <Pill on={c.drums} set={c.setDrums}>Bateria</Pill>
      <Pill on={c.guide && canGuide} set={c.setGuide} off={!canGuide}>Guitarra-guia</Pill>
      <Pill on={c.loop && !scored} set={c.setLoop} off={playing || scored}>Repetir</Pill>
    </>
  )
  return (
    <div className={`stage-view ${direction === 'horizontal' ? 'horizontal-mode' : ''} ${fire ? 'on-fire' : ''}`}>
      <div className="stage-view-guitar">
        <Guitar3D ref={s.guitar} marks={s.marks} frets={s.frets} hold views={!playing} label="Guitarra mostrando onde apertar" />
      </div>
      <div className="stage-view-lane">
        <Highway s={s} />
        {s.preparing && <strong className="preparing" role="status">Preparando a gravação...</strong>}
        {s.count > 0 && <strong key={s.count} className="count-in" aria-hidden>{s.count}</strong>}
      </div>
      <div className="stage-view-score">
        <FingerList marks={s.marks} />
        {scored && (
          <>
            <div className="stage-view-crowd" aria-hidden>
              <Icon name="horns" size={76} />
              <div className="crowd-bar"><i style={{ '--mood': s.crowd, background: s.crowd > 0.66 ? 'var(--green)' : s.crowd > 0.33 ? 'var(--sulfur)' : 'var(--blood)' } as CSSProperties} /></div>
              <span>Público</span>
            </div>
            <div className="stage-view-combo" aria-hidden>
              <strong key={x} className={`x${x}`}>{x}x</strong>
              <div className="combo-dots">{Array.from({ length: 10 }, (_, i) => <i key={i} className={x === 4 || i < tally.combo % 10 ? 'on' : ''} />)}</div>
              <span>{fire ? 'Pegando fogo!' : `${tally.combo} seguidas`}</span>
              <Feedback s={s} />
            </div>
          </>
        )}
      </div>
      <div className="stage-view-bar">
        {timeline && <Timeline s={s} from={timeline.from} />}
        <button className="play" onClick={c.toggle} aria-label={playing ? 'Parar' : 'Tocar'}><Glyph name={playing ? 'stop' : 'play'} size={26} /></button>
        <div className="stepper" role="group" aria-label="Velocidade">
          <button onClick={() => c.step(-1)} disabled={c.slowest} aria-label="Mais devagar"><Glyph name="minus" /></button>
          <span><strong>{Math.round(c.speed * 100)}%</strong><small>{Math.round(s.chart.bpm * c.speed)} bpm</small></span>
          <button onClick={() => c.step(1)} disabled={c.fastest} aria-label="Mais rápido"><Glyph name="plus" /></button>
        </div>
        {wide ? <div className="pills">{pills}</div> : <details className="stage-view-more"><summary>Ajustes</summary><div className="pills">{pills}</div></details>}
        <VolumesButton recording={recording?.on} guide={c.guide && canGuide} drums={c.drums} click={c.click} />
        <HighwayButton />
        <div className="stage-view-input">{input}</div>
        <FullscreenButton />
      </div>
    </div>
  )
}
