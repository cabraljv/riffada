import { Sheet } from './Sheet'

export type Ask = { titulo: string; texto: string; sim: string; faz: () => void }
export function Confirm({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  return (
    <Sheet onClose={onClose} label={ask.titulo}>
      <div className="ask">
        <h2>{ask.titulo}</h2>
        <p>{ask.texto}</p>
        <div className="row">
          <button className="btn btn-line" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={() => { onClose(); ask.faz() }}>{ask.sim}</button>
        </div>
      </div>
    </Sheet>
  )
}
