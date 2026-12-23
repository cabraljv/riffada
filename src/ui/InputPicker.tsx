import { useEffect, useRef, useState } from 'react'
import { detectPitch } from '../audio/detect'
import { inputs, shortName, looksLikeCable } from '../audio/mic'
import { freqToMidi, noteName } from '../music/theory'
import { useStore } from '../state/store'
import type { AudioInput } from '../types/sound'
import { Amp } from './Amp'
import { Icon } from './Icon'
import { Sheet } from './Sheet'
import { useListen } from './useListen'

/** Barrinhas de volume, movidas direto no DOM a cada quadro. */
export function LevelBars({ active }: { active: boolean }) {
  const box = useRef<HTMLSpanElement>(null)
  useListen(active, (f) => {
    const v = Math.min(1, Math.sqrt(f.level) * 2.4)
    box.current?.childNodes.forEach((b, i) => (b as HTMLElement).style.setProperty('--on', v * 8 > i ? '1' : '0'))
  }, () => {})
  return <span className="level" ref={box} aria-hidden>{[8, 13, 18, 22, 17, 12, 9, 7].map((h, i) => <i key={i} style={{ height: h }} />)}</span>
}

/** Escolha do aparelho, com teste ao vivo: toque uma nota e veja se o app entende. */
export function InputSheet({ onClose }: { onClose: () => void }) {
  const chosen = useStore((s) => s.input)
  const cable = useStore((s) => s.cable)
  const monitor = useStore((s) => s.monitor)
  const set = useStore((s) => s.set)
  const [list, setList] = useState<AudioInput[]>([])
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [quiet, setQuiet] = useState(true)

  const meterState = useRef({ last: 0, quietCount: 0 })
  useEffect(() => setError(''), [chosen])
  const ready = useListen(true, (f) => {
    const m = meterState.current
    if (f.at - m.last < 0.08) return
    m.last = f.at
    m.quietCount = f.level < 0.004 ? m.quietCount + 1 : 0
    setQuiet(m.quietCount > 12)
    const p = detectPitch(f.samples.subarray(4096), f.rate)
    if (p && p.clarity > 0.9) setNote(noteName(freqToMidi(p.freq)))
  }, setError, { input: chosen })
  // Os nomes só aparecem depois da permissão, e a lista muda quando um cabo entra ou sai.
  useEffect(() => {
    let gone = false
    const refresh = () => void inputs().then((l) => !gone && setList(l))
    if (ready || error) refresh()
    navigator.mediaDevices?.addEventListener?.('devicechange', refresh)
    return () => {
      gone = true
      navigator.mediaDevices?.removeEventListener?.('devicechange', refresh)
    }
  }, [ready, error])

  const named = list.filter((d) => d.name)
  // O id muda de um endereço para outro; o nome, não.
  const current = named.find((d) => d.id === chosen.id) ?? named.find((d) => chosen.id && d.name === chosen.name)
  return (
    <Sheet onClose={onClose} label="Entrada da guitarra">
      <div className="input-sheet">
        <Icon name="cable" size={110} playOnMount />
        <h2>De onde vem o som?</h2>
        <p>Ligue a pedaleira ou a placa no USB e escolha ela aqui. Sem cabo, o microfone também serve.</p>
        <label>Entrada
          <select value={current?.id ?? chosen.id} onChange={(e) => {
            const d = named.find((x) => x.id === e.target.value)
            // O som no fone precisa ser religado de propósito: um microfone tomado por cabo daria microfonia.
            set({ input: d ?? { id: '', name: '' }, ...(d ? { cable: looksLikeCable(d.name) } : { cable: false }), monitor: { ...monitor, on: false } })
          }}>
            <option value="">Automática: guitarra no cabo, se houver</option>
            {chosen.id && !current && <option value={chosen.id}>{shortName(chosen.name)} (desligada)</option>}
            {named.map((d) => <option key={d.id} value={d.id}>{shortName(d.name)}</option>)}
          </select>
        </label>
        <label className="switch"><input type="checkbox" checked={cable} onChange={(e) => set({ cable: e.target.checked })} /> A guitarra chega por cabo ou USB</label>
        <p className="muted">{cable ? 'A guia e a bateria podem tocar normalmente: o app só ouve a guitarra.' : 'Use fone. No microfone, o app cala a guia para não ouvir a si mesmo.'}</p>
        {error ? <p className="error" role="alert">{error}</p> : (
          <div className="input-test" aria-live="polite">
            <LevelBars active={ready} />
            <strong>{quiet || !note ? 'Toque uma nota' : note}</strong>
            <span>{quiet ? 'Nada chegando. Confira o volume da guitarra e da pedaleira.' : 'Ouvindo você. Som limpo é o que o app entende melhor.'}</span>
          </div>
        )}
        <Amp />
        <button className="btn" onClick={onClose}>Pronto</button>
      </div>
    </Sheet>
  )
}

/** Mostra de onde o app está ouvindo e abre a escolha. */
export function InputButton({ listening, switchable = !listening }: { listening: boolean; switchable?: boolean }) {
  const name = useStore((s) => s.input.name)
  const [open, setOpen] = useState(false)
  const short = name ? shortName(name) : 'automática'
  return (
    <>
      <button className="input-button" disabled={!switchable} onClick={() => setOpen(true)} aria-label={`Entrada: ${short}. Trocar`}>
        <LevelBars active={listening} />
        <span>{listening ? `Ouvindo: ${short}` : `Entrada: ${short}`}</span>
      </button>
      {open && <InputSheet onClose={() => setOpen(false)} />}
    </>
  )
}
