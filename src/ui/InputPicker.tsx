import { useEffect, useRef, useState } from 'react'
import { detectPitch } from '../audio/detect'
import { inputs, shortName, looksLikeCable } from '../audio/mic'
import { t } from '../i18n'
import { freqToMidi, noteName } from '../music/theory'
import { useStore } from '../state/store'
import type { AudioInput } from '../types/sound'
import { Amp } from './Amp'
import { Icon } from './Icon'
import { Sheet } from './Sheet'
import { useListen } from './useListen'

/** Little volume bars, moved straight in the DOM on every frame. */
export function LevelBars({ active }: { active: boolean }) {
  const box = useRef<HTMLSpanElement>(null)
  useListen(active, (f) => {
    const v = Math.min(1, Math.sqrt(f.level) * 2.4)
    box.current?.childNodes.forEach((b, i) => (b as HTMLElement).style.setProperty('--on', v * 8 > i ? '1' : '0'))
  }, () => {})
  return <span className="level" ref={box} aria-hidden>{[8, 13, 18, 22, 17, 12, 9, 7].map((h, i) => <i key={i} style={{ height: h }} />)}</span>
}

/** Choice of device, with a live test: play a note and see whether the app gets it. */
export function InputSheet({ onClose }: { onClose: () => void }) {
  const chosen = useStore((s) => s.input)
  const cable = useStore((s) => s.cable)
  const monitor = useStore((s) => s.monitor)
  const set = useStore((s) => s.set)
  const [list, setList] = useState<AudioInput[]>([])
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [quiet, setQuiet] = useState(true)

  const meterState = useRef({ last: 0, quietCount: 0 })
  useEffect(() => setError(''), [chosen])
  const ready = useListen(true, (f) => {
    const m = meterState.current
    if (f.at - m.last < 0.08) return
    m.last = f.at
    m.quietCount = f.level < 0.004 ? m.quietCount + 1 : 0
    setQuiet(m.quietCount > 12)
    const p = detectPitch(f.samples.subarray(4096), f.rate)
    if (p && p.clarity > 0.9) setNote(noteName(freqToMidi(p.freq)))
  }, setError, { input: chosen })
  // The names only show up after the permission, and the list changes when a cable goes in or out.
  useEffect(() => {
    let gone = false
    const refresh = () => void inputs().then((l) => !gone && setList(l))
    if (ready || error) refresh()
    navigator.mediaDevices?.addEventListener?.('devicechange', refresh)
    return () => {
      gone = true
      navigator.mediaDevices?.removeEventListener?.('devicechange', refresh)
    }
  }, [ready, error])

  const named = list.filter((d) => d.name)
  // The id changes from one address to another; the name does not.
  const current = named.find((d) => d.id === chosen.id) ?? named.find((d) => chosen.id && d.name === chosen.name)
  const words = t.sound.input
  return (
    <Sheet onClose={onClose} label={words.title}>
      <div className="input-sheet">
        <Icon name="cable" size={110} playOnMount />
        <h2>{words.question}</h2>
        <p>{words.text}</p>
        <label>{words.label}
          <select value={current?.id ?? chosen.id} onChange={(e) => {
            const d = named.find((x) => x.id === e.target.value)
            // The sound in the headphones has to be turned back on by hand: a microphone taken for a cable would feed back.
            set({ input: d ?? { id: '', name: '' }, ...(d ? { cable: looksLikeCable(d.name) } : { cable: false }), monitor: { ...monitor, on: false } })
          }}>
            <option value="">{words.automatic}</option>
            {chosen.id && !current && <option value={chosen.id}>{words.unplugged(shortName(chosen.name))}</option>}
            {named.map((d) => <option key={d.id} value={d.id}>{shortName(d.name)}</option>)}
          </select>
        </label>
        <label className="switch"><input type="checkbox" checked={cable} onChange={(e) => set({ cable: e.target.checked })} /> {words.cable}</label>
        <p className="muted">{cable ? words.cableAbout : words.micAbout}</p>
        {error ? <p className="error" role="alert">{error}</p> : (
          <div className="input-test" aria-live="polite">
            <LevelBars active={ready} />
            <strong>{quiet || !note ? words.playNote : note}</strong>
            <span>{quiet ? words.quiet : words.hearing}</span>
          </div>
        )}
        <Amp />
        <button className="btn" onClick={onClose}>{t.common.done}</button>
      </div>
    </Sheet>
  )
}

/** Shows where the app is listening from and opens the choice. */
export function InputButton({ listening, switchable = !listening }: { listening: boolean; switchable?: boolean }) {
  const name = useStore((s) => s.input.name)
  const [open, setOpen] = useState(false)
  const words = t.sound.input
  const short = name ? shortName(name) : words.noName
  return (
    <>
      <button className="input-button" disabled={!switchable} onClick={() => setOpen(true)} aria-label={words.change(short)}>
        <LevelBars active={listening} />
        <span>{listening ? words.listening(short) : words.from(short)}</span>
      </button>
      {open && <InputSheet onClose={() => setOpen(false)} />}
    </>
  )
}
