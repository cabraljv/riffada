import { t } from '../i18n'
import { Sheet } from './Sheet'

export type Ask = { title: string; text: string; yes: string; act: () => void }
export function Confirm({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  return (
    <Sheet onClose={onClose} label={ask.title}>
      <div className="ask">
        <h2>{ask.title}</h2>
        <p>{ask.text}</p>
        <div className="row">
          <button className="btn btn-line" onClick={onClose}>{t.common.cancel}</button>
          <button className="btn" onClick={() => { onClose(); ask.act() }}>{ask.yes}</button>
        </div>
      </div>
    </Sheet>
  )
}
