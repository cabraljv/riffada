import { useEffect, useRef } from 'react'
import { useLatest } from '../hooks'

export type Brush = { g: CanvasRenderingContext2D; w: number; h: number; t: number; color: (name: string) => string }
/**
 * A drawing that moves. `draw` returns true while there is still motion; standing still, it costs nothing.
 * Changing `wake` draws again.
 */
export function Canvas({ draw, wake, label, className = '' }: { draw: (p: Brush) => boolean; wake?: unknown; label: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const latest = useLatest(draw)
  const wakeUp = useRef(() => {})
  useEffect(() => {
    const c = ref.current!
    const g = c.getContext?.('2d')
    if (!g) return
    const css = getComputedStyle(c)
    const colors = new Map<string, string>()
    const color = (n: string) => colors.get(n) ?? (colors.set(n, css.getPropertyValue(`--${n}`).trim() || '#fff'), colors.get(n)!)
    let raf = 0
    const frame = (ms: number) => {
      raf = 0
      const k = Math.min(2, devicePixelRatio || 1)
      const [w, h] = [c.clientWidth, c.clientHeight]
      if (!w || !h) return
      if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) [c.width, c.height] = [Math.round(w * k), Math.round(h * k)]
      g.setTransform(k, 0, 0, k, 0, 0)
      g.clearRect(0, 0, w, h)
      if (latest.current({ g, w, h, t: ms / 1000, color })) wakeUp.current()
    }
    wakeUp.current = () => {
      raf ||= requestAnimationFrame(frame)
    }
    const ro = new ResizeObserver(() => wakeUp.current())
    ro.observe(c)
    wakeUp.current()
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
      wakeUp.current = () => {}
    }
  }, [latest])
  useEffect(() => wakeUp.current(), [wake])
  return <canvas ref={ref} className={`canvas ${className}`} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />
}

/** Traces y = f(x), with x from 0 to 1 and y from -1 to 1, inside the given band. */
export function trace(g: CanvasRenderingContext2D, w: number, mid: number, half: number, f: (x: number) => number, x0 = 0) {
  const n = Math.max(60, Math.round(w / 2))
  g.beginPath()
  for (let i = 0; i <= n; i++) g.lineTo(x0 + (i / n) * w, mid - f(i / n) * half)
  g.stroke()
}
