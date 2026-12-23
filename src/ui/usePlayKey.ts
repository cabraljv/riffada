import { useEffect } from 'react'
import { useLatest } from './hooks'

/** Barra de espaço no player: começa e para. Com `batendo`, é batida no ritmo. */
export function usePlayKey(o: { tapping: boolean; hits: () => void; toggle: () => void }) {
  const live = useLatest(o)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      // Batendo no ritmo, o espaço é sempre batida, mesmo com o foco ainda no botão de tocar.
      const { tapping, hits, toggle } = live.current
      if (e.code !== 'Space' || (!tapping && (e.target as HTMLElement).closest('button, a, input, textarea, select, summary'))) return
      e.preventDefault()
      if (e.repeat) return
      if (tapping) hits()
      else toggle()
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && live.current.tapping) e.preventDefault()
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
    }
  }, [live])
}
