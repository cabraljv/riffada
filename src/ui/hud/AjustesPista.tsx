import { useState } from 'react'
import { useStore } from '../../state/store'
import type { Pista, RotuloAcorde, Sentido } from '../../tipos/pista'
import { Glyph } from '../Glyph'
import { Sheet } from '../Sheet'
import { FOGO } from './types'

const SENTIDOS: [Sentido, string][] = [['vertical', 'Vertical'], ['horizontal', 'Horizontal']]
const ROTULOS: [RotuloAcorde, string][] = [['casas', 'Número das casas'], ['nome', 'Nome do acorde']]

function Escolha<T extends string>({ titulo, opcoes, valor, muda }: { titulo: string; opcoes: [T, string][]; valor: T; muda: (v: T) => void }) {
  return (
    <div className="ajuste-pista">
      <strong>{titulo}</strong>
      <div className="segmented" role="radiogroup" aria-label={titulo}>
        {opcoes.map(([v, nome]) => <button key={v} role="radio" aria-checked={valor === v} onClick={() => muda(v)}>{nome}</button>)}
      </div>
    </div>
  )
}

/** Como as notas aparecem na hora de tocar. Vale na hora, até com a música andando. */
export function AjustesPista() {
  const pista = useStore((s) => s.pista)
  const set = useStore((s) => s.set)
  const muda = (p: Partial<Pista>) => set({ pista: { ...pista, ...p } })
  return (
    <div className="ajustes-pista">
      <Escolha titulo="Sentido da pista" opcoes={SENTIDOS} valor={pista.sentido} muda={(sentido) => muda({ sentido })} />
      <p className="muted">{pista.sentido === 'horizontal' ? 'As notas vêm da direita, como numa tablatura: a corda mais fina fica em cima.' : 'As notas vêm de cima, na sua direção.'}</p>
      <Escolha titulo="Acordes na pista" opcoes={ROTULOS} valor={pista.acorde} muda={(acorde) => muda({ acorde })} />
      <p className="muted">{pista.acorde === 'nome' ? 'Um bloco com o nome cobre as cordas do acorde, e a seta diz para que lado palhetar. Riff e solo continuam com números.' : 'Cada corda mostra a casa que você aperta.'}</p>
      <label className="switch"><input type="checkbox" checked={pista.efeitos} onChange={(e) => muda({ efeitos: e.target.checked })} /> Efeitos: faíscas no acerto e fogo com {FOGO} em cheio seguidas</label>
    </div>
  )
}

/** Abre os mesmos ajustes sem sair da música. */
export function BotaoPista() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="round" onClick={() => setOpen(true)} title="Ajustes da pista" aria-label="Ajustes da pista"><Glyph name="pista" /></button>
      {open && <Sheet onClose={() => setOpen(false)} label="Ajustes da pista"><div className="input-sheet"><h2>Pista</h2><AjustesPista /><button className="btn" onClick={() => setOpen(false)}>Pronto</button></div></Sheet>}
    </>
  )
}
