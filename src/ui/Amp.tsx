import { useEffect, useState } from 'react'
import { monitor } from '../audio/monitor'
import { PEDALS, pedalboardOf, PEDALBOARDS } from '../data/pedalboards'
import { t } from '../i18n'
import { useStore } from '../state/store'
import type { MonitorSettings, Pedals, Pedal, AmpTone, Tone } from '../types/sound'
import * as content from './content'
import { Glyph } from './Glyph'
import { Sheet } from './Sheet'
import { canMonitor } from './useMonitor'

const AMP_TONES: AmpTone[] = ['auto', 'clean', 'crunch', 'metal', 'direct']

const readStatus = () => ({ delay: monitor.delay, tone: monitor.tone, error: monitor.error })
/** This changes outside React: checks it every now and then. */
function useMonitorStatus() {
  const [status, setStatus] = useState(readStatus)
  useEffect(() => {
    const id = setInterval(() => setStatus((a) => {
      const b = readStatus()
      return a.delay === b.delay && a.tone === b.tone && a.error === b.error ? a : b
    }), 500)
    return () => clearInterval(id)
  }, [])
  return status
}

/** The pedals in order, each with its own amount. */
function Pedalboard({ pedals, change }: { pedals: Pedals; change: (p: Pedals) => void }) {
  const stomp = (id: Pedal) => {
    const { [id]: on, ...rest } = pedals
    change(on === undefined ? { ...pedals, [id]: 0.5 } : rest)
  }
  return (
    <div className="pedals" role="group" aria-label={t.sound.pedalsTitle}>
      {PEDALS.map((id) => {
        const amount = pedals[id]
        const { name, about } = t.sound.pedals[id]
        return (
          <div key={id} className="pedal">
            <button aria-pressed={amount !== undefined} onClick={() => stomp(id)}><strong>{name}</strong><small>{about}</small></button>
            <input type="range" min={0} max={1} step={0.05} value={amount ?? 0.5} disabled={amount === undefined} aria-label={t.sound.amount(name)} onChange={(e) => change({ ...pedals, [id]: +e.target.value })} />
          </div>
        )
      })}
    </div>
  )
}

/** The guitar sound in the headphones of the computer: turns it on and picks the tone and the volume. `pedalboard` also shows the pedals and the ready-made sounds. */
export function Amp({ pedalboard = false }: { pedalboard?: boolean }) {
  const settings = useStore((s) => s.monitor)
  const { on, tone, volume, pedals = {} } = settings
  const allowed = useStore(canMonitor)
  const set = useStore((s) => s.set)
  const status = useMonitorStatus()
  const change = (p: Partial<MonitorSettings>) => set({ monitor: { ...settings, ...p } })
  const preset = pedalboardOf(tone, pedals)
  const words = t.sound
  return (
    <div className={pedalboard ? 'amp amp-wide' : 'amp'}>
      <label className="switch"><input type="checkbox" checked={on && allowed} disabled={!allowed} onChange={(e) => change({ on: e.target.checked })} /> {words.hear}</label>
      {!allowed ? <p className="muted">{words.needsCable}</p> : on && (
        <>
          {pedalboard && (
            <>
              <h3>{words.presets.title}</h3>
              <div className="presets" role="group" aria-label={words.presets.title}>
                {PEDALBOARDS.map((p) => <button key={p.id} aria-pressed={p === preset} onClick={() => change({ tone: p.tone, pedals: p.pedals })}>{words.pedalboards[p.id].name}</button>)}
              </div>
              <p className="muted">{preset ? words.pedalboards[preset.id].about : words.presets.none}</p>
              <h3>{words.amp}</h3>
            </>
          )}
          <div className="segmented" role="radiogroup" aria-label={words.amp}>
            {AMP_TONES.map((x) => <button key={x} role="radio" aria-checked={tone === x} onClick={() => change({ tone: x })}>{words.tones[x]}</button>)}
          </div>
          <p className="muted">{words.tonesAbout[tone]}{tone === 'auto' && ` ${words.now(words.tones[status.tone])}`}</p>
          {pedalboard && (
            <>
              <h3>{words.pedalsTitle}</h3>
              <Pedalboard pedals={pedals} change={(p) => change({ pedals: p })} />
              <button className="link" disabled={!Object.keys(pedals).length} onClick={() => change({ pedals: {} })}>{words.allOff}</button>
            </>
          )}
          <label>{words.volume}<input type="range" min={0} max={1.5} step={0.05} value={volume} onChange={(e) => change({ volume: +e.target.value })} /></label>
          {status.error && <p className="error" role="alert">{content.problem(status.error)}</p>}
          {status.delay !== null && <p className="muted">{words.delay(status.delay)}{status.delay > 30 && ` ${words.delayFelt}`}</p>}
        </>
      )}
    </div>
  )
}

/** The sound in a few words: the ready-made pedalboard, or the amp and how many pedals. */
function describe(real: Tone | 'direct', tone: AmpTone, pedals: Pedals = {}) {
  const preset = pedalboardOf(tone, pedals)
  return preset ? t.sound.pedalboards[preset.id].name : t.sound.custom(t.sound.tones[real], Object.keys(pedals).length)
}

/** Shows the sound in use and opens the settings. */
export function AmpButton() {
  const { on, tone, pedals } = useStore((s) => s.monitor)
  const allowed = useStore(canMonitor)
  const name = describe(useMonitorStatus().tone, tone, pedals)
  const [open, setOpen] = useState(false)
  if (!allowed) return null
  const { title, button } = t.sound
  return (
    <>
      <button className="input-button" onClick={() => setOpen(true)} aria-label={on ? button.onLabel(name) : button.offLabel}>
        <Glyph name="sound" size={20} />
        <span>{on ? button.on(name) : button.off}</span>
      </button>
      {open && <Sheet onClose={() => setOpen(false)} label={title}><div className="input-sheet"><h2>{title}</h2><Amp pedalboard /><button className="btn" onClick={() => setOpen(false)}>{t.common.done}</button></div></Sheet>}
    </>
  )
}
