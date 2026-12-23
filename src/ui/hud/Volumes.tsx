import { useEffect, useRef, useState } from 'react'
import { EMPTY } from '../../state/progress'
import { useStore } from '../../state/store'
import type { Volumes } from '../../types/sound'
import { Glyph } from '../Glyph'
import { canMonitor } from '../useMonitor'

function Volume({ name, value, change, isOff }: { name: string; value: number; change: (v: number) => void; isOff?: boolean }) {
  return (
    <label className={isOff ? 'off' : ''}>
      <span>{name}{isOff && <small> não está tocando</small>}</span>
      {/* Solto o controle, a barra de espaço volta a ser da música. */}
      <input type="range" min={0} max={1.5} step={0.05} value={value} onChange={(e) => change(+e.target.value)} onPointerUp={(e) => e.currentTarget.blur()} />
      <output>{Math.round(value * 100)}%</output>
    </label>
  )
}

/** Volume de cada som, separado. Abre por cima da barra, sem cobrir a pista, para ajustar tocando. */
export function VolumesButton({ recording, guide, drums, click }: { /** Se cada som está ligado; sem gravação nesta música, não vem. */ recording?: boolean; guide: boolean; drums: boolean; click: boolean }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const volumes = useStore((s) => s.volumes)
  const monitor = useStore((s) => s.monitor)
  const inHeadphones = useStore(canMonitor) && monitor.on
  const set = useStore((s) => s.set)
  const change = (k: keyof Volumes) => (v: number) => set({ volumes: { ...volumes, [k]: v } })
  useEffect(() => {
    if (!open) return
    const onOutside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('pointerdown', onOutside)
    addEventListener('keydown', esc)
    return () => {
      removeEventListener('pointerdown', onOutside)
      removeEventListener('keydown', esc)
    }
  }, [open])
  return (
    <div className="volumes" ref={box}>
      <button className="round" onClick={() => setOpen(!open)} aria-expanded={open} title="Volumes" aria-label="Volumes"><Glyph name="sound" /></button>
      {open && (
        <div className="volumes-panel" role="group" aria-label="Volume de cada som">
          {recording !== undefined && <Volume name="Gravação" value={volumes.recording} change={change('recording')} isOff={!recording} />}
          <Volume name="Guitarra-guia" value={volumes.guide} change={change('guide')} isOff={!guide} />
          <Volume name="Bateria" value={volumes.drums} change={change('drums')} isOff={!drums} />
          <Volume name="Metrônomo" value={volumes.click} change={change('click')} isOff={!click} />
          {inHeadphones && <Volume name="Minha guitarra" value={monitor.volume} change={(volume) => set({ monitor: { ...monitor, volume } })} />}
          <button className="link" onClick={() => set({ volumes: EMPTY.volumes })}>Voltar ao normal</button>
        </div>
      )}
    </div>
  )
}
