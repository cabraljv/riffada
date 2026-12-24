import { useEffect, useState, type RefObject } from 'react'
import { StrumEar } from '../audio/strum-ear'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { rateFor, type Note } from '../music/chart'
import { LIBRARY } from '../music/chords'
import { log } from '../log/log'
import { explain } from './content'
import { Glyph } from './Glyph'
import { InputButton } from './InputPicker'
import { useListen, useListenPref } from './useListen'

const ALL = LIBRARY.flatMap((g) => g.chords)
type Verdict = { n: number; v: 'perfect' | 'good' | 'miss'; title: string; text: string }

/**
 * Hears the guitar while the chord is on screen and says how each strum came out. `mutedUntil` is until when to ignore
 * the sound of the app itself. `onHeard` tells if it was clean and if it counted as the chord asked for, even with a
 * string failing. `semitones` is how far from standard tuning the guitar sounds (another tuning, a capo).
 */
export function ChordListener({ name, notes, mutedUntil, onHeard, semitones = 0 }: { name: string; notes: Note[]; mutedUntil: RefObject<number>; onHeard: (clean: boolean, counted: boolean, /** The string that failed, 0 = 6th. */ failed?: number) => void; semitones?: number }) {
  const [listen, setListen] = useListenPref()
  const [ear] = useState(() => new StrumEar())
  const [said, setSaid] = useState<Verdict | null>(null)
  const [error, setError] = useState('')
  const listening = useListen(listen && !error, (raw) => {
    const f = semitones ? { ...raw, rate: raw.rate * rateFor(semitones) } : raw
    if (f.at < mutedUntil.current) return ear.reset()
    const b = ear.hear(f, name, notes, ALL)
    if (!b) return
    if (!b.right) {
      log.add({ type: 'chord', chord: name, how: 'heard', ok: false, heard: b.heardAs, ms: 0 })
      setSaid((d) => ({ n: (d?.n ?? 0) + 1, v: 'miss', title: t.chords.listener.soundsLike(say.chord(b.heardAs)), text: t.chords.listener.checkFingers(say.chord(name)) }))
      return
    }
    const d = b.slip
    log.add({ type: 'chord', chord: name, how: 'heard', ok: true, ms: 0 })
    setSaid((x) => ({ n: (x?.n ?? 0) + 1, ...(d ? { v: 'good', ...explain({ v: 'good', reason: 'partial', slip: d }, { chord: name, notes }) } : { v: 'perfect', title: t.chords.listener.clean(say.chord(name)), text: t.chords.listener.allRang }) }))
    onHeard(!d, b.counted, d ? 6 - d.string : undefined)
  }, setError)
  useEffect(() => {
    ear.reset()
    setSaid(null)
  }, [name, notes, ear])

  const p = t.chords.listener
  if (!listen) return <button data-needs="device" className="btn btn-line" onClick={() => setListen(true)}><Glyph name="mic" /> {p.start}</button>
  return (
    <div className="listener" data-needs="device">
      <div className={`listener-said ${said?.v ?? ''}`} aria-live="polite">
        <strong key={said?.n}>{error ? p.deaf : said ? said.title : listening ? p.play(say.chord(name)) : t.practice.round.opening}</strong>
        <span>{error || (said ? said.text : p.strumAll)}</span>
      </div>
      <div className="row">
        {error && <button className="pill" onClick={() => setError('')}>{t.common.tryAgain}</button>}
        <InputButton listening={listening} switchable />
        <button className="link" onClick={() => setListen(false)}>{p.stop}</button>
      </div>
    </div>
  )
}
