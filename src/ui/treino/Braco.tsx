import { useRef, useState, type KeyboardEvent } from 'react'
import { STRING_SPOKEN } from '../../music/theory'
import { useStore } from '../../state/store'
import { useMedia } from '../hooks'

export const CASAS = 13
const PONTOS: Record<number, number> = { 3: 1, 5: 1, 7: 1, 9: 1, 12: 2 }
export type Sinal = 'certo' | 'errado' | 'dica'

/** Braço para apontar: em pé no celular, deitado na tela larga. Uma parada de tabulação só, setas para andar. */
export function Braco({ sinais, corda, onPick }: { sinais: Record<string, Sinal>; corda: number; onPick?: (string: number, fret: number) => void }) {
  const left = useStore((s) => s.canhoto)
  const wide = useMedia('(min-width: 900px)')
  const [at, setAt] = useState<[number, number]>([corda, 0])
  const box = useRef<HTMLDivElement>(null)
  // No celular a 6ª corda fica à esquerda, como no diagrama; deitado, a 6ª fica embaixo, como na tablatura.
  const place = (s: number, f: number) => {
    const across = (wide ? 5 - s : left ? 5 - s : s) + 1
    const along = (wide && left ? CASAS - 1 - f : f) + 2
    return wide ? { gridRow: across, gridColumn: along } : { gridColumn: across + 1, gridRow: along - 1 }
  }
  const keys = (e: KeyboardEvent) => {
    const [s, f] = at
    const m: Record<string, [number, number]> = wide
      ? { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowRight: [0, left ? -1 : 1], ArrowLeft: [0, left ? 1 : -1] }
      : { ArrowRight: [left ? -1 : 1, 0], ArrowLeft: [left ? 1 : -1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }
    const d = m[e.key]
    if (!d) return
    e.preventDefault()
    const to: [number, number] = [Math.min(5, Math.max(0, s + d[0])), Math.min(CASAS - 1, Math.max(0, f + d[1]))]
    setAt(to)
    box.current?.querySelector<HTMLElement>(`[data-k="${to[0]}:${to[1]}"]`)?.focus()
  }
  return (
    <div ref={box} className={`braco ${wide ? 'deitado' : 'em-pe'} ${onPick ? '' : 'so-olhar'}`} role="group" aria-label="Braço da guitarra, casas 0 a 12" onKeyDown={keys}>
      {Array.from({ length: CASAS }, (_, f) => (
        <span key={`n${f}`} className={`braco-casa ${PONTOS[f] ? 'marcada' : ''}`} style={wide ? { gridRow: 7, gridColumn: place(0, f).gridColumn } : { gridColumn: 1, gridRow: place(0, f).gridRow }} aria-hidden>{f}</span>
      ))}
      {Array.from({ length: 6 }, (_, s) => Array.from({ length: CASAS }, (_, f) => {
        const k = `${s}:${f}`
        return (
          <button key={k} data-k={k} style={place(s, f)} disabled={!onPick} tabIndex={at[0] === s && at[1] === f ? 0 : -1}
            className={`${f === 0 ? 'solta' : ''} ${s === corda ? 'pedida' : ''} ${sinais[k] ?? ''}`} aria-label={`${STRING_SPOKEN[s]}, ${6 - s}ª corda, ${f ? `casa ${f}` : 'solta'}`}
            onFocus={() => setAt([s, f])} onPointerDown={(e) => { if (e.button === 0) onPick?.(s, f) }} onClick={(e) => { if (e.detail === 0) onPick?.(s, f) }}>
            <i style={{ ['--grossa' as string]: `${3.4 - s * 0.42}px` }} />
          </button>
        )
      }))}
    </div>
  )
}
