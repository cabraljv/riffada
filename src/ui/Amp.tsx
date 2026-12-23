import { useEffect, useState } from 'react'
import { monitor } from '../audio/monitor'
import { PEDALS, pedalboardOf, PEDALBOARDS } from '../data/pedalboards'
import { useStore } from '../state/store'
import type { MonitorSettings, Pedals, Pedal, AmpTone, Tone } from '../types/sound'
import { Glyph } from './Glyph'
import { Sheet } from './Sheet'
import { canMonitor } from './useMonitor'

const TONE_NAME: Record<Tone | 'direct', string> = { clean: 'Limpo', crunch: 'Crunch', metal: 'Metal', direct: 'Sem efeito' }
const AMP_TONES: [AmpTone, string][] = [['auto', 'Da música'], ['clean', TONE_NAME.clean], ['crunch', TONE_NAME.crunch], ['metal', TONE_NAME.metal], ['direct', TONE_NAME.direct]]
const ABOUT: Record<AmpTone, string> = {
  auto: 'O app troca o som junto com a música.',
  clean: 'Para dedilhado, balada e acorde aberto.',
  crunch: 'Um pouco de sujeira: rock clássico e punk.',
  metal: 'Muita distorção e grave firme.',
  direct: 'Para quando a sua pedaleira já manda o som pronto.',
}

const readStatus = () => ({ delay: monitor.delay, tone: monitor.tone, error: monitor.error })
/** Isto muda fora do React: confere de vez em quando. */
function useMonitorStatus() {
  const [status, setNow] = useState(readStatus)
  useEffect(() => {
    const id = setInterval(() => setNow((a) => {
      const b = readStatus()
      return a.delay === b.delay && a.tone === b.tone && a.error === b.error ? a : b
    }), 500)
    return () => clearInterval(id)
  }, [])
  return status
}

/** Os pedais em ordem, cada um com o seu botão de quanto. */
function Pedalboard({ pedals, change }: { pedals: Pedals; change: (p: Pedals) => void }) {
  const stomp = (id: Pedal) => {
    const { [id]: on, ...rest } = pedals
    change(on === undefined ? { ...pedals, [id]: 0.5 } : rest)
  }
  return (
    <div className="pedals" role="group" aria-label="Pedais">
      {PEDALS.map(({ id, name, about }) => {
        const amount = pedals[id]
        return (
          <div key={id} className="pedal">
            <button aria-pressed={amount !== undefined} onClick={() => stomp(id)}><strong>{name}</strong><small>{about}</small></button>
            <input type="range" min={0} max={1} step={0.05} value={amount ?? 0.5} disabled={amount === undefined} aria-label={`Quanto de ${name}`} onChange={(e) => change({ ...pedals, [id]: +e.target.value })} />
          </div>
        )
      })}
    </div>
  )
}

/** O som da guitarra no fone do computador: liga, escolhe o timbre e o volume. `pedaleira` mostra também os pedais e os sons prontos. */
export function Amp({ pedalboard = false }: { pedalboard?: boolean }) {
  const settings = useStore((s) => s.monitor)
  const { on, tone, volume, pedals = {} } = settings
  const allowed = useStore(canMonitor)
  const set = useStore((s) => s.set)
  const status = useMonitorStatus()
  const change = (p: Partial<MonitorSettings>) => set({ monitor: { ...settings, ...p } })
  const preset = pedalboardOf(tone, pedals)
  return (
    <div className={pedalboard ? 'amp amp-wide' : 'amp'}>
      <label className="switch"><input type="checkbox" checked={on && allowed} disabled={!allowed} onChange={(e) => change({ on: e.target.checked })} /> Ouvir minha guitarra no fone do computador</label>
      {!allowed ? <p className="muted">Escolha a pedaleira ou a placa na entrada e marque que a guitarra chega por cabo. No microfone daria microfonia.</p> : on && (
        <>
          {pedalboard && (
            <>
              <h3>Pedaleiras prontas</h3>
              <div className="presets" role="group" aria-label="Pedaleiras prontas">
                {PEDALBOARDS.map((p) => <button key={p.name} aria-pressed={p === preset} onClick={() => change({ tone: p.tone, pedals: p.pedals })}>{p.name}</button>)}
              </div>
              <p className="muted">{preset?.about ?? 'Escolha uma ou monte a sua embaixo.'}</p>
              <h3>Amplificador</h3>
            </>
          )}
          <div className="segmented" role="radiogroup" aria-label="Amplificador">
            {AMP_TONES.map(([t, name]) => <button key={t} role="radio" aria-checked={tone === t} onClick={() => change({ tone: t })}>{name}</button>)}
          </div>
          <p className="muted">{ABOUT[tone]}{tone === 'auto' && ` Agora: ${TONE_NAME[status.tone]}.`}</p>
          {pedalboard && (
            <>
              <h3>Pedais</h3>
              <Pedalboard pedals={pedals} change={(p) => change({ pedals: p })} />
              <button className="link" disabled={!Object.keys(pedals).length} onClick={() => change({ pedals: {} })}>Desligar todos os pedais</button>
            </>
          )}
          <label>Volume da guitarra<input type="range" min={0} max={1.5} step={0.05} value={volume} onChange={(e) => change({ volume: +e.target.value })} /></label>
          {status.error && <p className="error" role="alert">{status.error}</p>}
          {status.delay !== null && <p className="muted">Atraso aproximado: {status.delay} ms.{status.delay > 30 && ' Dá para sentir. Fone com fio e outros programas de áudio fechados ajudam.'}</p>}
        </>
      )}
    </div>
  )
}

/** O som em poucas palavras: a pedaleira pronta ou o amplificador e quantos pedais. */
function describe(real: Tone | 'direct', tone: AmpTone, pedals: Pedals = {}) {
  const n = Object.keys(pedals).length
  return pedalboardOf(tone, pedals)?.name ?? `${TONE_NAME[real]}${n ? ` + ${n} ${n === 1 ? 'pedal' : 'pedais'}` : ''}`
}

/** Mostra o som que está valendo e abre os ajustes. */
export function AmpButton() {
  const { on, tone, pedals } = useStore((s) => s.monitor)
  const allowed = useStore(canMonitor)
  const name = describe(useMonitorStatus().tone, tone, pedals)
  const [open, setOpen] = useState(false)
  if (!allowed) return null
  return (
    <>
      <button className="input-button" onClick={() => setOpen(true)} aria-label={on ? `Som no fone: ${name}. Trocar` : 'Ouvir a guitarra no fone'}>
        <Glyph name="sound" size={20} />
        <span>{on ? `Fone: ${name}` : 'Som no fone'}</span>
      </button>
      {open && <Sheet onClose={() => setOpen(false)} label="Som da guitarra"><div className="input-sheet"><h2>Som da guitarra</h2><Amp pedalboard /><button className="btn" onClick={() => setOpen(false)}>Pronto</button></div></Sheet>}
    </>
  )
}
