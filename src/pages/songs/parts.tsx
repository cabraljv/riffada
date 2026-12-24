import { useEffect, useMemo, useState } from 'react'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { log } from '../../log/log'
import { arrange } from '../../music/simplify'
import { appSpelling } from '../../music/spelling'
import { chordName, transpose, type Chord } from '../../music/theory'
import type { Reward } from '../../rules/earnings'
import { href } from '../../router'
import { useStore } from '../../state/store'
import type { Version } from '../../types/save'
import { ChordDiagram } from '../../ui/ChordDiagram'
import { Icon } from '../../ui/Icon'
import { Picks } from '../../ui/Patch'
import { Stepper } from '../../ui/Stepper'

export function ChordStrip({ shapes, known }: { shapes: string[]; known: string[] }) {
  return (
    <div className="strip">
      {shapes.map((c) => (
        <a key={c} href={href('chords', c)} className={known.includes(c) ? 'known' : ''}>
          <strong>{say.chord(c)}</strong><ChordDiagram name={c} width={88} /><small>{known.includes(c) ? t.songs.chordKnown : t.songs.chordNew}</small>
        </a>
      ))}
    </div>
  )
}

export function Done({ reward: r, onAgain }: { reward: Reward; onAgain: () => void }) {
  return (
    <div className="finish">
      <Icon name="horns" size={180} loop />
      <h1>{t.songs.done.title}</h1>
      <Picks n={r.picks} size={40} />
      <p className="finish-fans">{t.common.fans(String(r.fans))}</p>
      <div className="row"><button className="btn btn-line" onClick={onAgain}>{t.songs.done.again}</button><a className="btn" href={href('songs')}>{t.songs.done.others}</a></div>
    </div>
  )
}

/** Version, key and capo. `sound` is the key that sounds on the recording. */
export function useArrangement(names: string[], sound: Chord | null, sheetCapo: number, start: { version: Version; shift: number | null }, keep?: (p: { version: Version; shift: number | null }) => void) {
  const [version, setVersion] = useState(start.version)
  const [shift, setShift] = useState<number | null>(start.shift)
  const useCapo = useStore((s) => s.capo)
  const setPref = useStore((s) => s.set)
  const known = Object.keys(useStore((s) => s.chords))
  const list = known.join()
  const arr = useMemo(() => {
    const a = arrange(names, version, { known: list.split(',').filter(Boolean), useCapo, sheetCapo, shift })
    // The original version keeps what the sheet says: an "F7M" there is the Fmaj7 the person already learned.
    const map = Object.fromEntries(Object.entries(a.map).map(([name, shape]) => [name, appSpelling(shape)]))
    return { ...a, map, shapes: [...new Set(Object.values(map))] }
  }, [names, version, useCapo, sheetCapo, shift, list])
  // Key and version change the difficulty: the progress on a song only makes sense with the two kept apart.
  useEffect(() => {
    log.context({ version, shift: arr.shift, capo: arr.capo })
    return () => log.context({})
  }, [version, arr])
  const change = (p: { version?: Version; shift?: number | null }) => {
    const next = { version: p.version ?? version, shift: p.shift === undefined ? shift : p.shift }
    setVersion(next.version)
    setShift(next.shift)
    keep?.(next)
    log.add({ type: 'song', action: 'arrangement', id: location.hash.split('/').at(-1) ?? '', arrangement: next.version, shift: next.shift })
  }
  const step = (d: number) => {
    const n = arr.shift + d
    change({ shift: n > 6 ? n - 12 : n < -5 ? n + 12 : n })
  }
  const key = sound && chordName(transpose({ ...sound, quality: sound.quality === 'm' ? 'm' : 'maj', bass: null }, arr.shift))
  const p = t.songs.arrange
  const panel = (
    <div className="arrange">
      <div className="segmented" role="radiogroup" aria-label={p.version}>
        {(['easy', 'power', 'original'] as const).map((m) => <button key={m} role="radio" aria-checked={version === m} onClick={() => change({ version: m })}>{p.versions[m]}</button>)}
      </div>
      <div className="tool"><span>{p.key}</span><Stepper label={p.key} value={key ? say.chord(key) : arr.shift === 0 ? p.originalKey : p.moved(arr.shift)} small={arr.shift === 0 ? p.sameKey : p.semitones(arr.shift)} onStep={step} /></div>
      <p className="arrange-capo">{arr.capo ? <><strong>{p.capoAt(arr.capo)}</strong> {p.capoWhy}</> : p.noCapo}{arr.shift !== 0 && ` ${p.otherKey}`}</p>
      {shift !== null && (
        <button className="link" onClick={() => change({ shift: null })}>{version === 'easy' && !useCapo ? p.easiestKey : p.recordingKey}</button>
      )}
      {(version === 'easy' || sheetCapo > 0) && <label className="switch"><input type="checkbox" checked={useCapo} onChange={(e) => setPref({ capo: e.target.checked })} /> {p.haveCapo}</label>}
    </div>
  )
  /** Without a capo at home, the person plays the same shapes and sounds lower: that is what the app has to hear. */
  const capo = useCapo ? arr.capo : 0
  return { arr, version, panel, known, capo }
}
