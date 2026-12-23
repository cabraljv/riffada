import { useEffect } from 'react'
import { useLatest } from './hooks'

/** Barra de espaço no player: começa e para. Com `batendo`, é batida no ritmo. */
export function useTeclaTocar(o: { batendo: boolean; bate: () => void; alterna: () => void }) {
  const live = useLatest(o)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      // Batendo no ritmo, o espaço é sempre batida, mesmo com o foco ainda no botão de tocar.
      const { batendo, bate, alterna } = live.current
      if (e.code !== 'Space' || (!batendo && (e.target as HTMLElement).closest('button, a, input, textarea, select, summary'))) return
      e.preventDefault()
      if (e.repeat) return
      if (batendo) bate()
      else alterna()
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && live.current.batendo) e.preventDefault()
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
    }
  }, [live])
}
