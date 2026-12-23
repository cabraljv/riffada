import { useEffect, useRef } from 'react'
import { useLatest } from '../hooks'

export type Pincel = { g: CanvasRenderingContext2D; w: number; h: number; t: number; cor: (nome: string) => string }
/**
 * Desenho que se mexe. `desenha` devolve true enquanto ainda há movimento; parado, não gasta nada.
 * Trocar `acorda` redesenha.
 */
export function Lona({ desenha, acorda, rotulo, className = '' }: { desenha: (p: Pincel) => boolean; acorda?: unknown; rotulo: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const faz = useLatest(desenha)
  const liga = useRef(() => {})
  useEffect(() => {
    const c = ref.current!
    const g = c.getContext?.('2d')
    if (!g) return
    const css = getComputedStyle(c)
    const cores = new Map<string, string>()
    const cor = (n: string) => cores.get(n) ?? (cores.set(n, css.getPropertyValue(`--${n}`).trim() || '#fff'), cores.get(n)!)
    let raf = 0
    const quadro = (ms: number) => {
      raf = 0
      const k = Math.min(2, devicePixelRatio || 1)
      const [w, h] = [c.clientWidth, c.clientHeight]
      if (!w || !h) return
      if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) [c.width, c.height] = [Math.round(w * k), Math.round(h * k)]
      g.setTransform(k, 0, 0, k, 0, 0)
      g.clearRect(0, 0, w, h)
      if (faz.current({ g, w, h, t: ms / 1000, cor })) liga.current()
    }
    liga.current = () => {
      raf ||= requestAnimationFrame(quadro)
    }
    const ro = new ResizeObserver(() => liga.current())
    ro.observe(c)
    liga.current()
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
      liga.current = () => {}
    }
  }, [faz])
  useEffect(() => liga.current(), [acorda])
  return <canvas ref={ref} className={`lona ${className}`} {...(rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true })} />
}

/** Traça y = f(x), com x de 0 a 1 e y de -1 a 1, dentro da faixa dada. */
export function traca(g: CanvasRenderingContext2D, w: number, meio: number, alto: number, f: (x: number) => number, x0 = 0) {
  const n = Math.max(60, Math.round(w / 2))
  g.beginPath()
  for (let i = 0; i <= n; i++) g.lineTo(x0 + (i / n) * w, meio - f(i / n) * alto)
  g.stroke()
}
