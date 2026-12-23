import { useEffect, type RefObject } from 'react'
import { touchActivity } from './hooks'

/** Rola a página no ritmo da música. Rolar com a mão no meio não atrapalha. */
export function useAutoScroll(on: boolean, seconds: number, target: RefObject<HTMLElement | null>, stop: () => void) {
  useEffect(() => {
    if (!on) return
    let raf = 0
    let last = performance.now()
    let rest = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      touchActivity()
      const el = target.current
      if (!el) return
      rest += (Math.min(100, now - last) / 1000) * (el.offsetHeight / Math.max(20, seconds))
      last = now
      const px = Math.floor(rest)
      if (px) {
        rest -= px
        window.scrollBy({ top: px, behavior: 'instant' })
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1) stop()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [on, seconds]) // eslint-disable-line react-hooks/exhaustive-deps
}
