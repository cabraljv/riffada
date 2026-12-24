import { useEffect, useMemo, useRef, useState } from 'react'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { fingerSteps, LIBRARY, nextInLibrary, voicings } from '../music/chords'
import { appSpelling } from '../music/spelling'
import { parseChordName } from '../music/theory'
import { go, href, replace } from '../router'
import { rust } from '../rules/memory'
import { useStore } from '../state/store'
import { FINGER_COLORS, type Marks } from '../three/fingers'
import { ChordDiagram } from '../ui/ChordDiagram'
import { Glyph } from '../ui/Glyph'
import { fretRange, Guitar3D, type GuitarHandle } from '../ui/Guitar3D'
import { Icon } from '../ui/Icon'
import { HitParty, useHitParty } from '../ui/HitParty'
import { ChordListener } from '../ui/ChordListener'
import { useListenPref } from '../ui/useListen'
import { engine } from '../audio/engine'

/** Time to see that it was right before the next chord comes. */
const ADVANCE_DELAY = 1200

export function Chords({ name: asked = 'Em' }: { name?: string }) {
  const name = appSpelling(asked)
  const known = useStore((s) => s.chords)
  const practiced = useStore((s) => s.practiced)
  const [shape, setShape] = useState(0)
  const [q, setQ] = useState('')
  const guitar = useRef<GuitarHandle>(null)
  const cable = useStore((s) => s.cable)
  /** Through the microphone, the app's example would sound like the person playing. */
  const mutedUntil = useRef(0)
  const { party, hit, brokeStreak } = useHitParty()
  const [listen] = useListenPref()
  /** Got it right, here comes the next. Off, the same chord can be repeated. */
  const [autoNext, setAutoNext] = useState(true)
  const advanceTimer = useRef(0)
  useEffect(() => () => clearTimeout(advanceTimer.current), [name, autoNext])
  const onHeard = (clean: boolean, _counted: boolean, failed?: number) => {
    guitar.current?.strum(view!.notes)
    if (failed !== undefined) guitar.current?.markMiss(failed, null)
    if (!clean) return brokeStreak()
    mutedUntil.current = hit(`${say.chord(name)}!`)
    if (known[name]) practiced(name, true)
    if (!autoNext) return
    clearTimeout(advanceTimer.current)
    advanceTimer.current = window.setTimeout(() => {
      setShape(0)
      replace('chords', nextInLibrary(name))
    }, ADVANCE_DELAY)
  }
  const forms = useMemo(() => voicings(name), [name])
  const v = forms[Math.min(shape, forms.length - 1)]
  const view = useMemo(() => {
    if (!v) return null
    const notes = v.frets.flatMap((fret, string) => (fret < 0 ? [] : [{ string, fret, finger: v.fingers[string] }]))
    const marks: Marks = {
      notes, muted: v.frets.flatMap((f, i) => (f < 0 ? [i] : [])),
      ...(v.barre ? { barre: { ...v.barre, finger: v.fingers[v.barre.from] } } : {}),
    }
    const r = fretRange(notes)
    return { notes, marks, frets: (r[1] <= 4 ? [1, 4] : r) as [number, number] }
  }, [v])
  const record = known[name]
  const typed = q.trim() ? q.trim()[0].toUpperCase() + q.trim().slice(1) : ''
  const p = t.chords
  const pick = (c: string) => {
    setShape(0)
    go('chords', c)
  }
  return (
    <div className="page page-chords">
      <header className="page-head with-icon">
        <Icon name="neck" size={92} playOnMount />
        <h1>{p.title}</h1>
        <form onSubmit={(e) => { e.preventDefault(); if (parseChordName(typed)) pick(appSpelling(typed)) }}>
          <label>{p.search}
            <span className="search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="F#m7" autoCapitalize="off" autoCorrect="off" spellCheck={false} /><button className="btn" disabled={!parseChordName(typed)}>{p.show}</button></span>
          </label>
        </form>
      </header>
      {view && v ? (
        <section className="chord-view">
          <div className="chord-stage"><Guitar3D ref={guitar} marks={view.marks} frets={view.frets} views hold label={p.onNeck(say.spokenChord(name))} /><HitParty party={party} /></div>
          <div className="chord-info">
            <h2>{say.chord(name)}</h2>
            <p className="muted">{say.spokenChord(name)}</p>
            {forms.length > 1 && (
              <div className="segmented" role="radiogroup" aria-label={p.shapes}>
                {forms.map((f, i) => <button key={i} role="radio" aria-checked={shape === i} onClick={() => setShape(i)}>{i === 0 ? p.easiest : p.atFret(Math.min(...f.frets.filter((x) => x > 0)))}</button>)}
              </div>
            )}
            <ChordListener name={name} notes={view.notes} mutedUntil={mutedUntil} onHeard={onHeard} />
            {listen && <label className="switch"><input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.target.checked)} /> {p.autoNext(say.chord(nextInLibrary(name)))}</label>}
            <ul className="fingers static">
              {fingerSteps(v).map((s) => <li key={s.finger} className="on"><span><i style={{ background: FINGER_COLORS[s.finger] }}>{s.finger}</i>{say.finger(s)}</span></li>)}
            </ul>
            <div className="row">
              <button className="btn" onClick={() => { guitar.current?.strum(view.notes, true); if (!cable) mutedUntil.current = engine.now + 3 }}><Glyph name="sound" /> {t.common.listen}</button>
              {record && <button className="btn btn-line" onClick={() => practiced(name, true)}>{rust(record, Date.now()) >= 1 ? p.polished : p.playedNow}</button>}
            </div>
          </div>
        </section>
      ) : (
        <p className="error">{p.unknown(name)}</p>
      )}
      {LIBRARY.map((g) => (
        <section key={g.id}>
          <h2>{t.music.library[g.id]}</h2>
          <div className="chord-grid">
            {g.chords.map((c) => {
              const r = known[c]
              const state = !r ? '' : rust(r, Date.now()) >= 1 ? 'rust' : 'known'
              return (
                <a key={c} href={href('chords', c)} className={`${state} ${c === name ? 'sel' : ''}`} onClick={() => { setShape(0); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                  <strong>{say.chord(c)}</strong>
                  <ChordDiagram name={c} width={92} />
                  <small>{!r ? p.state.new : rust(r, Date.now()) >= 1 ? p.state.rusty : p.state.known}</small>
                </a>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
