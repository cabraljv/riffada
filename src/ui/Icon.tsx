import { useEffect, useRef, type CSSProperties } from 'react'
import type { Handle } from '../three/icon-renderer'
import type { IconName } from '../tipos/icone'
import { useLatest, useReducedMotion } from './hooks'

const renderer = () => import('../three/icon-renderer')

type Props = { name: IconName; size?: number; loop?: boolean; playOnMount?: boolean; className?: string; style?: CSSProperties }

/**
 * Ícone 3D animado. Mexe quando o ponteiro passa, no toque ou no foco do botão/link em volta;
 * `loop` repete com pausas (use só no item que pede atenção).
 */
export function Icon({ name, size = 48, loop = false, playOnMount = false, className, style }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const handle = useRef<Handle>(null)
  const reduced = useReducedMotion()
  const looping = useLatest(loop && !reduced)
  useEffect(() => {
    const canvas = ref.current!
    let gone = false
    let early = playOnMount && !reduced
    void renderer().then(({ icons }) => {
      if (gone) return
      const h = (handle.current = icons.mount(canvas, name, size))
      h.setLoop(looping.current)
      if (early) h.play()
    })
    const host = canvas.closest('a, button, [data-icon-host]') ?? canvas
    const play = () => {
      if (reduced) return
      if (handle.current) handle.current.play()
      else early = true
    }
    host.addEventListener('pointerenter', play)
    host.addEventListener('pointerdown', play)
    host.addEventListener('focusin', play)
    return () => {
      host.removeEventListener('pointerenter', play)
      host.removeEventListener('pointerdown', play)
      host.removeEventListener('focusin', play)
      gone = true
      handle.current?.dispose()
      handle.current = null
    }
  }, [name, size, reduced, playOnMount, looping])
  useEffect(() => handle.current?.setLoop(loop && !reduced), [loop, reduced, name, size])
  return <canvas ref={ref} aria-hidden className={`icon ${className ?? ''}`} style={{ width: size, height: size, ...style }} />
}
