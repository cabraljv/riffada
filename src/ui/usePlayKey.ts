import { useEffect } from 'react'
import { useLatest } from './hooks'

/** The space bar in the player: starts and stops. With `tapping`, it is a tap to the rhythm. */
export function usePlayKey(o: { tapping: boolean; hits: () => void; toggle: () => void }) {
  const live = useLatest(o)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      // While tapping, space is always a tap, even with the focus still on the play button.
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
