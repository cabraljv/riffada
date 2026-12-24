import { useEffect, useMemo, useRef } from 'react'
import type { Verdict } from '../../../audio/judge'
import { t } from '../../../i18n'
import * as say from '../../../i18n/say'
import { chordColors } from '../../../music/highway'
import { useStore } from '../../../state/store'
import { useLatest, useReducedMotion } from '../../hooks'
import { FIRE_STREAK, type HudState } from '../types'
import { CHORD_COLORS, V_COLOR } from './shared'
import { Fire } from './fire'
import { horizontal } from './horizontal'
import { vertical } from './vertical'

/** The next notes, in the direction and with the labels chosen in the settings. */
export function Highway({ s }: { s: HudState }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const style = useStore((x) => x.highway)
  const still = useReducedMotion()
  const { frame, outcome, chart } = s
  const colors = useMemo(() => chordColors(chart.events, CHORD_COLORS), [chart])
  const live = useLatest({ playing: s.playing, perfectStreak: s.tally.perfectStreak, style, still, colors })
  const redraw = useRef(() => {})
  useEffect(() => {
    const canvas = ref.current!
    const g = canvas.getContext('2d')!
    const seen = new Map<number, { v: Verdict; at: number }>()
    const fire = new Fire()
    let beat = 0
    let startBeat = 0
    let W = 0
    let H = 0
    let before = 0
    let raf = 0
    let direction = live.current.style.direction
    const drawing = () => (live.current.style.direction === 'horizontal' ? horizontal : vertical)
    const draw = () => {
      if (!W) return
      const { playing, perfectStreak, style: { chord, effects }, still: calm, colors: palette } = live.current
      const now = performance.now()
      const dt = Math.min(0.05, (now - before) / 1000)
      before = now
      const d = drawing()
      // Flames from one direction would float in midair in the other.
      if (direction !== live.current.style.direction) fire.putOut()
      direction = live.current.style.direction
      if (effects) fire.advance(dt, playing && perfectStreak >= FIRE_STREAK, d.embers(W, H), H, calm)
      else fire.putOut()
      g.clearRect(0, 0, W, H)
      d.draw({ g, W, H, beat, startBeat, now, chart, seen, label: chord, nameOf: say.chord, colors: palette, fire })
      fire.drawSparks(g)
      // While playing, every frame of the song already redraws. Stopped, the fire still has to die out.
      cancelAnimationFrame(raf)
      if (!playing && fire.alive) raf = requestAnimationFrame(draw)
    }
    redraw.current = draw
    const ro = new ResizeObserver(() => {
      const box = canvas.parentElement!
      const d = Math.min(devicePixelRatio, 2)
      W = box.clientWidth
      H = box.clientHeight
      canvas.width = W * d
      canvas.height = H * d
      g.setTransform(d, 0, 0, d, 0, 0)
      draw()
    })
    ro.observe(canvas.parentElement!)
    const offFrame = frame.on((b, from) => {
      beat = b
      startBeat = from
      draw()
    })
    const offOutcome = outcome.on((i, o) => {
      if (o === null) return seen.clear()
      seen.set(i, { v: o.v, at: performance.now() })
      const { style: { effects }, still: calm } = live.current
      if (o.v === 'miss' || !effects || calm || !W) return
      for (const n of chart.events[i].notes) {
        const [x, y] = drawing().hitPoint(W, H, n.string)
        fire.burst(x, y, H, V_COLOR[o.v], o.v === 'perfect' ? 9 : 4)
      }
    })
    void document.fonts?.ready.then(draw)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
      offFrame()
      offOutcome()
      redraw.current = () => {}
    }
  }, [chart, frame, outcome, live])
  // With the song stopped nothing else redraws: the choice has to show up at once.
  useEffect(() => redraw.current(), [style, s.playing])
  return <canvas ref={ref} role="img" aria-label={t.player.stage.highway} />
}
