import { useState } from 'react'
import { t } from '../../i18n'
import { useStore } from '../../state/store'
import type { HighwaySettings, ChordLabelMode, Direction } from '../../types/highway'
import { Glyph } from '../Glyph'
import { Sheet } from '../Sheet'
import { FIRE_STREAK } from './types'

const DIRECTIONS: Direction[] = ['horizontal', 'vertical']
const LABELS: ChordLabelMode[] = ['name', 'frets']

function Choice<T extends string>({ words, options, value, change }: { words: Record<T | 'title', string>; options: T[]; value: T; change: (v: T) => void }) {
  return (
    <div className="highway-setting">
      <strong>{words.title}</strong>
      <div className="segmented" role="radiogroup" aria-label={words.title}>
        {options.map((v) => <button key={v} role="radio" aria-checked={value === v} onClick={() => change(v)}>{words[v]}</button>)}
      </div>
    </div>
  )
}

/** How the notes show up while playing. Takes effect at once, even with the song running. */
export function HighwaySettingsPanel() {
  const highway = useStore((s) => s.highway)
  const set = useStore((s) => s.set)
  const change = (p: Partial<HighwaySettings>) => set({ highway: { ...highway, ...p } })
  const words = t.player.highway
  return (
    <div className="highway-settings">
      <Choice words={words.direction} options={DIRECTIONS} value={highway.direction} change={(direction) => change({ direction })} />
      <p className="muted">{words.directionAbout[highway.direction]}</p>
      <Choice words={words.chords} options={LABELS} value={highway.chord} change={(chord) => change({ chord })} />
      <p className="muted">{words.chordsAbout[highway.chord]}</p>
      <label className="switch"><input type="checkbox" checked={highway.effects} onChange={(e) => change({ effects: e.target.checked })} /> {words.effects(FIRE_STREAK)}</label>
    </div>
  )
}

/** Opens the same settings without leaving the song. */
export function HighwayButton() {
  const [open, setOpen] = useState(false)
  const { title, settings } = t.player.highway
  return (
    <>
      <button className="round" onClick={() => setOpen(true)} title={settings} aria-label={settings}><Glyph name="highway" /></button>
      {open && <Sheet onClose={() => setOpen(false)} label={settings}><div className="input-sheet"><h2>{title}</h2><HighwaySettingsPanel /><button className="btn" onClick={() => setOpen(false)}>{t.common.done}</button></div></Sheet>}
    </>
  )
}
