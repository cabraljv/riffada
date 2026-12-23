import { useCallback, useRef, useState } from 'react'
import { engine } from '../audio/engine'
import { effect } from '../audio/theory-sounds'
import { useStore } from '../state/store'

type Party = { n: number; text: string; inARow: number; filled: boolean }

/** Resposta de som e imagem para o que a pessoa acertou na guitarra. A sequência sobe o tom e enche o som. */
export function useHitParty() {
  const [party, setParty] = useState<Party>({ n: 0, text: '', inARow: 0, filled: true })
  const cable = useStore((s) => s.cable)
  const inARow = useRef(0)
  /** `cheio` é acerto completo; sem isso é um passo certo no caminho. Devolve até quando o app soa, para não se ouvir pelo microfone. */
  const hit = useCallback((text: string, filled = true, step = 0): number => {
    if (filled) effect.hit(++inARow.current)
    else effect.fit(step)
    setParty((f) => ({ n: f.n + 1, text, inARow: inARow.current, filled }))
    return cable ? 0 : engine.now + (filled ? 0.7 : 0.35)
  }, [cable])
  const brokeStreak = useCallback(() => void (inARow.current = 0), [])
  return { party, hit, brokeStreak }
}

const RAYS = Array.from({ length: 14 }, (_, i) => (i * 360) / 14)

/** Fica por cima da guitarra. Troca de chave a cada acerto, para a animação recomeçar. */
export function HitParty({ party }: { party: Party }) {
  if (!party.n) return null
  return (
    <div key={party.n} className={`hit-party ${party.filled ? 'full' : ''}`} aria-hidden>
      <i className="hit-party-glow" />
      {party.filled && (
        <svg viewBox="-100 -100 200 200" className="hit-party-rays">
          {RAYS.map((g) => <path key={g} d="M0 -58V-84" transform={`rotate(${g})`} />)}
        </svg>
      )}
      <strong>{party.text}</strong>
      {party.filled && party.inARow > 1 && <span>{party.inARow} seguidos</span>}
    </div>
  )
}
