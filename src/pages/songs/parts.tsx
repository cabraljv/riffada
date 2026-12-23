import { useEffect, useMemo, useState } from 'react'
import { log } from '../../log/log'
import { arrange } from '../../music/simplify'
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
          <strong>{c}</strong><ChordDiagram name={c} width={88} /><small>{known.includes(c) ? 'Você já sabe' : 'Novo'}</small>
        </a>
      ))}
    </div>
  )
}

export function Done({ reward: r, onAgain }: { reward: Reward; onAgain: () => void }) {
  return (
    <div className="finish">
      <Icon name="horns" size={180} loop />
      <h1>Bis, bis, bis</h1>
      <Picks n={r.picks} size={40} />
      <p className="finish-fans">Mais {r.fans} fãs.</p>
      <div className="row"><button className="btn btn-line" onClick={onAgain}>Tocar de novo</button><a className="btn" href={href('songs')}>Ver outras músicas</a></div>
    </div>
  )
}

/** Versão, tom e capotraste. `sound` é o tom que soa na gravação. */
export function useArrangement(names: string[], sound: Chord | null, sheetCapo: number, start: { version: Version; shift: number | null }, keep?: (p: { version: Version; shift: number | null }) => void) {
  const [version, setVersion] = useState(start.version)
  const [shift, setShift] = useState<number | null>(start.shift)
  const useCapo = useStore((s) => s.capo)
  const setPref = useStore((s) => s.set)
  const known = Object.keys(useStore((s) => s.chords))
  const list = known.join()
  const arr = useMemo(() => arrange(names, version, { known: list.split(',').filter(Boolean), useCapo, sheetCapo, shift }), [names, version, useCapo, sheetCapo, shift, list])
  // Tom e versão mudam a dificuldade: a evolução de uma música só faz sentido separando os dois.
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
  const away = Math.abs(arr.shift)
  const diff = arr.shift === 0 ? 'da gravação' : `${arr.shift > 0 ? '+' : '−'}${away} ${away === 1 ? 'semitom' : 'semitons'}`
  const panel = (
    <div className="arrange">
      <div className="segmented" role="radiogroup" aria-label="Versão">
        {([['easy', 'Fácil'], ['power', 'Power chords'], ['original', 'Original']] as const).map(([m, n]) => <button key={m} role="radio" aria-checked={version === m} onClick={() => change({ version: m })}>{n}</button>)}
      </div>
      <div className="tool"><span>Tom</span><Stepper label="Tom" value={key ?? (arr.shift === 0 ? 'Original' : `${arr.shift > 0 ? '+' : '−'}${away}`)} small={diff} onStep={step} /></div>
      <p className="arrange-capo">{arr.capo ? <><strong>Capotraste na casa {arr.capo}</strong> para soar nesse tom.</> : 'Sem capotraste.'}{arr.shift !== 0 && ' A gravação original é em outro tom.'}</p>
      {shift !== null && (
        <button className="link" onClick={() => change({ shift: null })}>{version === 'easy' && !useCapo ? 'Escolher o tom mais fácil para mim' : 'Voltar ao tom da gravação'}</button>
      )}
      {(version === 'easy' || sheetCapo > 0) && <label className="switch"><input type="checkbox" checked={useCapo} onChange={(e) => setPref({ capo: e.target.checked })} /> Tenho capotraste</label>}
    </div>
  )
  /** Sem capotraste em casa, a pessoa faz os mesmos desenhos e soa mais grave: é isso que o app precisa ouvir. */
  const capo = useCapo ? arr.capo : 0
  return { arr, version, panel, known, capo }
}
