import { useEffect, useRef, useState } from 'react'
import { engine } from '../audio/engine'
import type { Pulso } from '../data/teoria'
import { pulsos } from '../data/teoria/ajuda'
import { Glyph } from './Glyph'

const BATIDA = 0.5
const VOLTAS = 2

/** Linhas de notas iguais com o acento em destaque. A largura é a duração, então dá para comparar uma com a outra. */
export function Pulsos({ linhas }: { linhas: Pulso[] }) {
  const [agora, setAgora] = useState<{ linha: number; nota: number } | null>(null)
  const timer = useRef(0)
  useEffect(() => () => {
    clearInterval(timer.current)
    engine.stopClip()
  }, [])
  const maior = Math.max(...linhas.map((l) => l.tempos))
  const toca = (linha: number) => {
    const { grupos, tempos } = linhas[linha]
    const total = grupos.reduce((a, b) => a + b, 0)
    const passo = (tempos * BATIDA) / total
    clearInterval(timer.current)
    engine.clip(pulsos(grupos, VOLTAS), passo)
    const t0 = performance.now()
    timer.current = window.setInterval(() => {
      const n = Math.floor((performance.now() - t0) / 1000 / passo)
      if (n < total * VOLTAS) return setAgora({ linha, nota: n % total })
      clearInterval(timer.current)
      setAgora(null)
    }, 30)
  }
  return (
    <ul className="pulses">
      {linhas.map((l, i) => (
        <li key={l.nome}>
          <button type="button" className="round" onClick={() => toca(i)} aria-label={`Ouvir ${l.nome}`}><Glyph name="som" /></button>
          <div>
            <strong>{l.nome}</strong>
            <div className="pulse-row" style={{ width: `${(l.tempos / maior) * 100}%` }} role="img" aria-label={`Grupos de ${l.grupos.join(', ')}`}>
              {l.grupos.flatMap((g) => Array.from({ length: g }, (_, k) => k === 0)).map((forte, n) => (
                <i key={n} className={`${forte ? 'strong' : ''} ${agora?.linha === i && agora.nota === n ? 'now' : ''}`} />
              ))}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
