import { useEffect, useRef, useState } from 'react'
import { detectPitch } from '../audio/detect'
import { inputs, mic, micError, type AudioInput } from '../audio/mic'
import { freqToMidi, noteName } from '../music/theory'
import { useStore } from '../state/store'
import { Ampli } from './Ampli'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

/** Barrinhas de volume, movidas direto no DOM a cada quadro. */
export function LevelBars({ active }: { active: boolean }) {
  const box = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!active) return
    let stop: (() => void) | null = null
    let gone = false
    mic.listen((f) => {
      const v = Math.min(1, Math.sqrt(f.level) * 2.4)
      box.current?.childNodes.forEach((b, i) => (b as HTMLElement).style.setProperty('--on', v * 8 > i ? '1' : '0'))
    }).then((s) => (gone ? s() : (stop = s)), () => {})
    return () => {
      gone = true
      stop?.()
    }
  }, [active])
  return <span className="level" ref={box} aria-hidden>{[8, 13, 18, 22, 17, 12, 9, 7].map((h, i) => <i key={i} style={{ height: h }} />)}</span>
}

/** Escolha do aparelho, com teste ao vivo: toque uma nota e veja se o app entende. */
export function InputSheet({ onClose }: { onClose: () => void }) {
  const chosen = useStore((s) => s.entrada)
  const cable = useStore((s) => s.cabo)
  const retorno = useStore((s) => s.retorno)
  const set = useStore((s) => s.set)
  const [list, setList] = useState<AudioInput[]>([])
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [note, setNote] = useState('')
  const [quiet, setQuiet] = useState(true)

  useEffect(() => {
    let stop: (() => void) | null = null
    let gone = false
    let last = 0
    let silent = 0
    const refresh = () => void inputs().then((l) => !gone && setList(l))
    setError('')
    void (async () => {
      try {
        await mic.select(chosen.id ? chosen : null)
        const off = await mic.listen((f) => {
          if (f.at - last < 0.08) return
          last = f.at
          silent = f.level < 0.004 ? silent + 1 : 0
          setQuiet(silent > 12)
          const p = detectPitch(f.samples.subarray(4096), f.rate)
          if (p && p.clarity > 0.9) setNote(noteName(freqToMidi(p.freq)))
        })
        if (gone) return off()
        stop = off
        setReady(true)
        refresh()
      } catch (e) {
        if (gone) return
        setReady(false)
        setError(micError(e))
        refresh()
      }
    })()
    navigator.mediaDevices?.addEventListener?.('devicechange', refresh)
    return () => {
      gone = true
      stop?.()
      navigator.mediaDevices?.removeEventListener?.('devicechange', refresh)
    }
  }, [chosen])

  const named = list.filter((d) => d.nome)
  // O id muda de um endereço para outro; o nome, não.
  const atual = named.find((d) => d.id === chosen.id) ?? named.find((d) => chosen.id && d.nome === chosen.nome)
  return (
    <Sheet onClose={onClose} label="Entrada da guitarra">
      <div className="input-sheet">
        <Icon name="cabo" size={110} playOnMount />
        <h2>De onde vem o som?</h2>
        <p>Ligue a pedaleira ou a placa no USB e escolha ela aqui. Sem cabo, o microfone também serve.</p>
        <label>Entrada
          <select value={atual?.id ?? chosen.id} onChange={(e) => {
            const d = named.find((x) => x.id === e.target.value)
            // O som no fone precisa ser religado de propósito: um microfone tomado por cabo daria microfonia.
            set({ entrada: d ?? { id: '', nome: '' }, ...(d ? { cabo: !/micro|mic\b|webcam|camera|headset|airpods/i.test(d.nome) } : { cabo: false }), retorno: { ...retorno, ligado: false } })
          }}>
            <option value="">Padrão do sistema</option>
            {chosen.id && !atual && <option value={chosen.id}>{chosen.nome} (desligada)</option>}
            {named.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
          </select>
        </label>
        <label className="switch"><input type="checkbox" checked={cable} onChange={(e) => set({ cabo: e.target.checked })} /> A guitarra chega por cabo ou USB</label>
        <p className="muted">{cable ? 'A guia e a bateria podem tocar normalmente: o app só ouve a guitarra.' : 'Use fone. No microfone, o app cala a guia para não ouvir a si mesmo.'}</p>
        {error ? <p className="error" role="alert">{error}</p> : (
          <div className="input-test" aria-live="polite">
            <LevelBars active={ready} />
            <strong>{quiet || !note ? 'Toque uma nota' : note}</strong>
            <span>{quiet ? 'Nada chegando. Confira o volume da guitarra e da pedaleira.' : 'Ouvindo você. Som limpo é o que o app entende melhor.'}</span>
          </div>
        )}
        <Ampli />
        <button className="btn" onClick={onClose}>Pronto</button>
      </div>
    </Sheet>
  )
}

/** Mostra de onde o app está ouvindo e abre a escolha. */
export function InputButton({ listening }: { listening: boolean }) {
  const nome = useStore((s) => s.entrada.nome)
  const [open, setOpen] = useState(false)
  // "Cube Baby (USB Audio Device)" → só o que a pessoa reconhece.
  const short = nome.replace(/\s*\([^)]*\)\s*$/, '') || 'microfone'
  return (
    <>
      <button className="input-button" disabled={listening} onClick={() => setOpen(true)} aria-label={`Entrada: ${short}. Trocar`}>
        <LevelBars active={listening} />
        <span>{listening ? `Ouvindo: ${short}` : `Entrada: ${short}`}</span>
      </button>
      {open && <InputSheet onClose={() => setOpen(false)} />}
    </>
  )
}
