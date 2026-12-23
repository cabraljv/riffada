import { useEffect, useRef, type CSSProperties } from 'react'
import type { IconName } from '../data/types'
import { icons, type Handle } from '../three/icon-renderer'
import { useReducedMotion } from './hooks'

type Props = { name: IconName; size?: number; loop?: boolean; playOnMount?: boolean; className?: string; style?: CSSProperties }

/**
 * Ícone 3D animado. Mexe quando o ponteiro passa, no toque ou no foco do botão/link em volta;
 * `loop` repete com pausas (use só no item que pede atenção).
 */
export function Icon({ name, size = 48, loop = false, playOnMount = false, className, style }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const handle = useRef<Handle>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current!
    const h = (handle.current = icons.mount(canvas, name, size))
    const host = canvas.closest('a, button, [data-icon-host]') ?? canvas
    const play = () => !reduced && h.play()
    host.addEventListener('pointerenter', play)
    host.addEventListener('pointerdown', play)
    host.addEventListener('focusin', play)
    if (playOnMount) play()
    return () => {
      host.removeEventListener('pointerenter', play)
      host.removeEventListener('pointerdown', play)
      host.removeEventListener('focusin', play)
      h.dispose()
    }
  }, [name, size, reduced, playOnMount])
  useEffect(() => handle.current?.setLoop(loop && !reduced), [loop, reduced, name, size])
  return <canvas ref={ref} aria-hidden className={`icon ${className ?? ''}`} style={{ width: size, height: size, ...style }} />
}
