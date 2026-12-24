import { useEffect, useRef, useState } from 'react'
import { t } from '../../i18n'
import { EMPTY } from '../../state/progress'
import { useStore } from '../../state/store'
import type { Volumes } from '../../types/sound'
import { Glyph } from '../Glyph'
import { canMonitor } from '../useMonitor'

function Volume({ name, value, change, isOff }: { name: string; value: number; change: (v: number) => void; isOff?: boolean }) {
  return (
    <label className={isOff ? 'off' : ''}>
      <span>{name}{isOff && <small> {t.player.volumes.off}</small>}</span>
      {/* Once the slider is released, the space bar belongs to the song again. */}
      <input type="range" min={0} max={1.5} step={0.05} value={value} onChange={(e) => change(+e.target.value)} onPointerUp={(e) => e.currentTarget.blur()} />
      <output>{Math.round(value * 100)}%</output>
    </label>
  )
}

/** The volume of each sound, on its own. Opens above the bar without covering the highway, to adjust while playing. */
export function VolumesButton({ recording, guide, drums, click }: { /** Whether each sound is on; missing when this song has no recording. */ recording?: boolean; guide: boolean; drums: boolean; click: boolean }) {
  const { sounds, volumes: words } = t.player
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
      <button className="round" onClick={() => setOpen(!open)} aria-expanded={open} title={words.title} aria-label={words.title}><Glyph name="sound" /></button>
      {open && (
        <div className="volumes-panel" role="group" aria-label={words.label}>
          {recording !== undefined && <Volume name={sounds.recording} value={volumes.recording} change={change('recording')} isOff={!recording} />}
          <Volume name={sounds.guide} value={volumes.guide} change={change('guide')} isOff={!guide} />
          <Volume name={sounds.drums} value={volumes.drums} change={change('drums')} isOff={!drums} />
          <Volume name={sounds.click} value={volumes.click} change={change('click')} isOff={!click} />
          {inHeadphones && <Volume name={sounds.mine} value={monitor.volume} change={(volume) => set({ monitor: { ...monitor, volume } })} />}
          <button className="link" onClick={() => set({ volumes: EMPTY.volumes })}>{words.reset}</button>
        </div>
      )}
    </div>
  )
}
