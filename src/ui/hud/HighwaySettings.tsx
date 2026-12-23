import { useState } from 'react'
import { useStore } from '../../state/store'
import type { HighwaySettings, ChordLabelMode, Direction } from '../../types/highway'
import { Glyph } from '../Glyph'
import { Sheet } from '../Sheet'
import { FIRE_STREAK } from './types'

const DIRECTIONS: [Direction, string][] = [['horizontal', 'Horizontal'], ['vertical', 'Vertical']]
const LABELS: [ChordLabelMode, string][] = [['name', 'Nome do acorde'], ['frets', 'Número das casas']]

function Choice<T extends string>({ title, options, value, change }: { title: string; options: [T, string][]; value: T; change: (v: T) => void }) {
  return (
    <div className="highway-setting">
      <strong>{title}</strong>
      <div className="segmented" role="radiogroup" aria-label={title}>
        {options.map(([v, name]) => <button key={v} role="radio" aria-checked={value === v} onClick={() => change(v)}>{name}</button>)}
      </div>
    </div>
  )
}

/** Como as notas aparecem na hora de tocar. Vale na hora, até com a música andando. */
export function HighwaySettingsPanel() {
  const highway = useStore((s) => s.highway)
  const set = useStore((s) => s.set)
  const change = (p: Partial<HighwaySettings>) => set({ highway: { ...highway, ...p } })
  return (
    <div className="highway-settings">
      <Choice title="Sentido da pista" options={DIRECTIONS} value={highway.direction} change={(direction) => change({ direction })} />
      <p className="muted">{highway.direction === 'horizontal' ? 'As notas vêm da direita, como numa tablatura: a corda mais fina fica em cima.' : 'As notas vêm de cima, na sua direção.'}</p>
      <Choice title="Acordes na pista" options={LABELS} value={highway.chord} change={(chord) => change({ chord })} />
      <p className="muted">{highway.chord === 'name' ? 'Um bloco com o nome cobre as cordas do acorde, e a seta diz para que lado palhetar. Riff e solo continuam com números.' : 'Cada corda mostra a casa que você aperta.'}</p>
      <label className="switch"><input type="checkbox" checked={highway.effects} onChange={(e) => change({ effects: e.target.checked })} /> Efeitos: faíscas no acerto e fogo com {FIRE_STREAK} em cheio seguidas</label>
    </div>
  )
}

/** Abre os mesmos ajustes sem sair da música. */
export function HighwayButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="round" onClick={() => setOpen(true)} title="Ajustes da pista" aria-label="Ajustes da pista"><Glyph name="highway" /></button>
      {open && <Sheet onClose={() => setOpen(false)} label="Ajustes da pista"><div className="input-sheet"><h2>Pista</h2><HighwaySettingsPanel /><button className="btn" onClick={() => setOpen(false)}>Pronto</button></div></Sheet>}
    </>
  )
}
