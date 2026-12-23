import { useEffect, useMemo, useState } from 'react'
import { log } from '../../log/log'
import { arrange } from '../../music/simplify'
import { chordName, transpose, type Chord } from '../../music/theory'
import type { Reward } from '../../regras/ganhos'
import { href } from '../../router'
import { useStore } from '../../state/store'
import type { Versao } from '../../tipos/salvo'
import { ChordDiagram } from '../../ui/ChordDiagram'
import { Icon } from '../../ui/Icon'
import { Picks } from '../../ui/Patch'
import { Stepper } from '../../ui/Stepper'

export function ChordStrip({ shapes, known }: { shapes: string[]; known: string[] }) {
  return (
    <div className="strip">
      {shapes.map((c) => (
        <a key={c} href={href('acordes', c)} className={known.includes(c) ? 'known' : ''}>
          <strong>{c}</strong><ChordDiagram name={c} width={88} /><small>{known.includes(c) ? 'Você já sabe' : 'Novo'}</small>
        </a>
      ))}
    </div>
  )
}

export function Done({ reward: r, onAgain }: { reward: Reward; onAgain: () => void }) {
  return (
    <div className="finish">
      <Icon name="chifres" size={180} loop />
      <h1>Bis, bis, bis</h1>
      <Picks n={r.palhetas} size={40} />
      <p className="finish-fans">Mais {r.fas} fãs.</p>
      <div className="row"><button className="btn btn-line" onClick={onAgain}>Tocar de novo</button><a className="btn" href={href('musicas')}>Ver outras músicas</a></div>
    </div>
  )
}

/** Versão, tom e capotraste. `sound` é o tom que soa na gravação. */
export function useArrangement(names: string[], sound: Chord | null, sheetCapo: number, start: { versao: Versao; tom: number | null }, keep?: (p: { versao: Versao; tom: number | null }) => void) {
  const [versao, setVersao] = useState(start.versao)
  const [tom, setTom] = useState<number | null>(start.tom)
  const useCapo = useStore((s) => s.capo)
  const setPref = useStore((s) => s.set)
  const known = Object.keys(useStore((s) => s.chords))
  const list = known.join()
  const arr = useMemo(() => arrange(names, versao, { known: list.split(',').filter(Boolean), useCapo, sheetCapo, tom }), [names, versao, useCapo, sheetCapo, tom, list])
  // Tom e versão mudam a dificuldade: a evolução de uma música só faz sentido separando os dois.
  useEffect(() => {
    log.contexto({ versao, tom: arr.tom, capo: arr.capo })
    return () => log.contexto({})
  }, [versao, arr])
  const change = (p: { versao?: Versao; tom?: number | null }) => {
    const next = { versao: p.versao ?? versao, tom: p.tom === undefined ? tom : p.tom }
    setVersao(next.versao)
    setTom(next.tom)
    keep?.(next)
    log.ev({ tipo: 'musica', acao: 'arranjo', id: location.hash.split('/').at(-1) ?? '', arranjo: next.versao, tom: next.tom })
  }
  const step = (d: number) => {
    const n = arr.tom + d
    change({ tom: n > 6 ? n - 12 : n < -5 ? n + 12 : n })
  }
  const key = sound && chordName(transpose({ ...sound, quality: sound.quality === 'm' ? 'm' : 'maj', bass: null }, arr.tom))
  const away = Math.abs(arr.tom)
  const diff = arr.tom === 0 ? 'da gravação' : `${arr.tom > 0 ? '+' : '−'}${away} ${away === 1 ? 'semitom' : 'semitons'}`
  const panel = (
    <div className="arrange">
      <div className="segmented" role="radiogroup" aria-label="Versão">
        {([['facil', 'Fácil'], ['power', 'Power chords'], ['original', 'Original']] as const).map(([m, n]) => <button key={m} role="radio" aria-checked={versao === m} onClick={() => change({ versao: m })}>{n}</button>)}
      </div>
      <div className="tool"><span>Tom</span><Stepper label="Tom" value={key ?? (arr.tom === 0 ? 'Original' : `${arr.tom > 0 ? '+' : '−'}${away}`)} small={diff} onStep={step} /></div>
      <p className="arrange-capo">{arr.capo ? <><strong>Capotraste na casa {arr.capo}</strong> para soar nesse tom.</> : 'Sem capotraste.'}{arr.tom !== 0 && ' A gravação original é em outro tom.'}</p>
      {tom !== null && (
        <button className="link" onClick={() => change({ tom: null })}>{versao === 'facil' && !useCapo ? 'Escolher o tom mais fácil para mim' : 'Voltar ao tom da gravação'}</button>
      )}
      {(versao === 'facil' || sheetCapo > 0) && <label className="switch"><input type="checkbox" checked={useCapo} onChange={(e) => setPref({ capo: e.target.checked })} /> Tenho capotraste</label>}
    </div>
  )
  /** Sem capotraste em casa, a pessoa faz os mesmos desenhos e soa mais grave: é isso que o app precisa ouvir. */
  const capo = useCapo ? arr.capo : 0
  return { arr, versao, panel, known, capo }
}
