import { useEffect, useMemo, useRef, useState } from 'react'
import { fingerSteps, LIBRARY, nextInLibrary, voicings } from '../music/chords'
import { parseChordName, spokenChord } from '../music/theory'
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

/** Tempo para ver que acertou antes de vir o próximo acorde. */
const ADVANCE_DELAY = 1200

export function Chords({ name = 'Em' }: { name?: string }) {
  const known = useStore((s) => s.chords)
  const practiced = useStore((s) => s.practiced)
  const [shape, setShape] = useState(0)
  const [q, setQ] = useState('')
  const guitar = useRef<GuitarHandle>(null)
  const cable = useStore((s) => s.cable)
  /** Pelo microfone, o exemplo do app soaria como a pessoa tocando. */
  const mutedUntil = useRef(0)
  const { party, hit, brokeStreak } = useHitParty()
  const [listen] = useListenPref()
  /** Acertou, vem o próximo. Desligado, dá para repetir o mesmo acorde. */
  const [autoNext, setAutoNext] = useState(true)
  const advanceTimer = useRef(0)
  useEffect(() => () => clearTimeout(advanceTimer.current), [name, autoNext])
  const onHeard = (clean: boolean, _valeu: boolean, failed?: number) => {
    guitar.current?.strum(view!.notes)
    if (failed !== undefined) guitar.current?.markMiss(failed, null)
    if (!clean) return brokeStreak()
    mutedUntil.current = hit(`${name}!`)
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
  const pick = (c: string) => {
    setShape(0)
    go('chords', c)
  }
  return (
    <div className="page page-chords">
      <header className="page-head with-icon">
        <Icon name="neck" size={92} playOnMount />
        <h1>Acordes</h1>
        <form onSubmit={(e) => { e.preventDefault(); if (parseChordName(typed)) pick(typed) }}>
          <label>Procurar um acorde
            <span className="search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="F#m7" autoCapitalize="off" autoCorrect="off" spellCheck={false} /><button className="btn" disabled={!parseChordName(typed)}>Ver</button></span>
          </label>
        </form>
      </header>
      {view && v ? (
        <section className="chord-view">
          <div className="chord-stage"><Guitar3D ref={guitar} marks={view.marks} frets={view.frets} views hold label={`${spokenChord(name)} no braço`} /><HitParty party={party} /></div>
          <div className="chord-info">
            <h2>{name}</h2>
            <p className="muted">{spokenChord(name)}</p>
            {forms.length > 1 && (
              <div className="segmented" role="radiogroup" aria-label="Posição">
                {forms.map((f, i) => <button key={i} role="radio" aria-checked={shape === i} onClick={() => setShape(i)}>{i === 0 ? 'Mais fácil' : `Casa ${Math.min(...f.frets.filter((x) => x > 0))}`}</button>)}
              </div>
            )}
            <ChordListener name={name} notes={view.notes} mutedUntil={mutedUntil} onHeard={onHeard} />
            {listen && <label className="switch"><input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.target.checked)} /> Acertou, vem o próximo: {nextInLibrary(name)}</label>}
            <ul className="fingers static">
              {fingerSteps(v).map((s) => <li key={s.finger} className="on"><span><i style={{ background: FINGER_COLORS[s.finger] }}>{s.finger}</i>{s.text}</span></li>)}
            </ul>
            <div className="row">
              <button className="btn" onClick={() => { guitar.current?.strum(view.notes, true); if (!cable) mutedUntil.current = engine.now + 3 }}><Glyph name="sound" /> Ouvir</button>
              {record && <button className="btn btn-line" onClick={() => practiced(name, true)}>{rust(record, Date.now()) >= 1 ? 'Toquei, tirar a ferrugem' : 'Toquei agora'}</button>}
            </div>
          </div>
        </section>
      ) : (
        <p className="error">Não conheço o acorde {name}. Escreva como na cifra: Am, F#m7, C9, D/F#.</p>
      )}
      {LIBRARY.map((g) => (
        <section key={g.title}>
          <h2>{g.title}</h2>
          <div className="chord-grid">
            {g.chords.map((c) => {
              const r = known[c]
              const state = !r ? '' : rust(r, Date.now()) >= 1 ? 'rust' : 'known'
              return (
                <a key={c} href={href('chords', c)} className={`${state} ${c === name ? 'sel' : ''}`} onClick={() => { setShape(0); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                  <strong>{c}</strong>
                  <ChordDiagram name={c} width={92} />
                  <small>{!r ? 'Falta aprender' : rust(r, Date.now()) >= 1 ? 'Enferrujando' : 'Você sabe'}</small>
                </a>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
