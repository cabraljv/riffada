import { useCallback, useRef, useState } from 'react'
import { engine } from '../audio/engine'
import { efeito } from '../audio/teoria-sons'
import { useStore } from '../state/store'

type Festa = { n: number; texto: string; seguidas: number; cheio: boolean }

/** Resposta de som e imagem para o que a pessoa acertou na guitarra. A sequência sobe o tom e enche o som. */
export function useAcerto() {
  const [festa, setFesta] = useState<Festa>({ n: 0, texto: '', seguidas: 0, cheio: true })
  const cabo = useStore((s) => s.cabo)
  const seguidas = useRef(0)
  /** `cheio` é acerto completo; sem isso é um passo certo no caminho. Devolve até quando o app soa, para não se ouvir pelo microfone. */
  const acertou = useCallback((texto: string, cheio = true, passo = 0): number => {
    if (cheio) efeito.acerto(++seguidas.current)
    else efeito.encaixe(passo)
    setFesta((f) => ({ n: f.n + 1, texto, seguidas: seguidas.current, cheio }))
    return cabo ? 0 : engine.now + (cheio ? 0.7 : 0.35)
  }, [cabo])
  const quebrou = useCallback(() => void (seguidas.current = 0), [])
  return { festa, acertou, quebrou }
}

const RAIOS = Array.from({ length: 14 }, (_, i) => (i * 360) / 14)

/** Fica por cima da guitarra. Troca de chave a cada acerto, para a animação recomeçar. */
export function Acerto({ festa }: { festa: Festa }) {
  if (!festa.n) return null
  return (
    <div key={festa.n} className={`acerto ${festa.cheio ? 'cheio' : ''}`} aria-hidden>
      <i className="acerto-luz" />
      {festa.cheio && (
        <svg viewBox="-100 -100 200 200" className="acerto-raios">
          {RAIOS.map((g) => <path key={g} d="M0 -58V-84" transform={`rotate(${g})`} />)}
        </svg>
      )}
      <strong>{festa.texto}</strong>
      {festa.cheio && festa.seguidas > 1 && <span>{festa.seguidas} seguidos</span>}
    </div>
  )
}
