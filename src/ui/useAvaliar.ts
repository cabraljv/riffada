import { useCallback } from 'react'
import { useStore } from '../state/store'
import type { Mode } from '../tipos/modo'

/**
 * Quem avalia. As músicas têm uma escolha e o treino tem outra: marcar as próprias cartas não pode desligar a
 * avaliação das músicas. Enquanto a pessoa não escolher nada no treino, ele segue as músicas.
 */
export function useAvaliar(onde: 'musica' | 'treino'): [Mode, (m: Mode) => void] {
  const musica = useStore((s) => s.avaliar)
  const treino = useStore((s) => s.avaliarTreino)
  const set = useStore((s) => s.set)
  const muda = useCallback((m: Mode) => set(onde === 'treino' ? { avaliarTreino: m } : { avaliar: m }), [onde, set])
  return [onde === 'treino' && treino !== 'auto' ? treino : musica, muda]
}
