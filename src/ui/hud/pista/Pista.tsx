import { useEffect, useMemo, useRef } from 'react'
import type { Verdict } from '../../../audio/judge'
import { coresDosAcordes } from '../../../music/pista'
import { useStore } from '../../../state/store'
import { useLatest, useReducedMotion } from '../../hooks'
import { FOGO, type HudState } from '../types'
import { CORES_ACORDE, V_COLOR } from './comum'
import { Fogo } from './fogo'
import { horizontal } from './horizontal'
import { vertical } from './vertical'

/** As próximas notas, no sentido e com o rótulo escolhidos nos ajustes. */
export function Pista({ s }: { s: HudState }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const jeito = useStore((x) => x.pista)
  const parado = useReducedMotion()
  const { frame, outcome, chart } = s
  const cores = useMemo(() => coresDosAcordes(chart.events, CORES_ACORDE), [chart])
  const live = useLatest({ playing: s.playing, cheias: s.tally.cheias, jeito, parado, cores })
  const redesenha = useRef(() => {})
  useEffect(() => {
    const canvas = ref.current!
    const g = canvas.getContext('2d')!
    const seen = new Map<number, { v: Verdict; at: number }>()
    const fogo = new Fogo()
    let beat = 0
    let largada = 0
    let W = 0
    let H = 0
    let antes = 0
    let raf = 0
    let sentido = live.current.jeito.sentido
    const desenho = () => (live.current.jeito.sentido === 'horizontal' ? horizontal : vertical)
    const draw = () => {
      if (!W) return
      const { playing, cheias, jeito: { acorde, efeitos }, parado: quieto, cores: paleta } = live.current
      const now = performance.now()
      const dt = Math.min(0.05, (now - antes) / 1000)
      antes = now
      const d = desenho()
      // As chamas de um sentido ficariam soltas no ar do outro.
      if (sentido !== live.current.jeito.sentido) fogo.apaga()
      sentido = live.current.jeito.sentido
      if (efeitos) fogo.anda(dt, playing && cheias >= FOGO, d.brasas(W, H), H, quieto)
      else fogo.apaga()
      g.clearRect(0, 0, W, H)
      d.desenha({ g, W, H, beat, largada, now, chart, seen, rotulo: acorde, cores: paleta, fogo })
      fogo.desenhaFaiscas(g)
      // Tocando, cada quadro da música já redesenha. Parada, é o fogo que falta apagar.
      cancelAnimationFrame(raf)
      if (!playing && fogo.vivo) raf = requestAnimationFrame(draw)
    }
    redesenha.current = draw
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
    const offFrame = frame.on((b, de) => {
      beat = b
      largada = de
      draw()
    })
    const offOutcome = outcome.on((i, o) => {
      if (o === null) return seen.clear()
      seen.set(i, { v: o.v, at: performance.now() })
      const { jeito: { efeitos }, parado: quieto } = live.current
      if (o.v === 'erro' || !efeitos || quieto || !W) return
      for (const n of chart.events[i].notes) {
        const [x, y] = desenho().toque(W, H, n.string)
        fogo.estoura(x, y, H, V_COLOR[o.v], o.v === 'otimo' ? 9 : 4)
      }
    })
    void document.fonts?.ready.then(draw)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
      offFrame()
      offOutcome()
      redesenha.current = () => {}
    }
  }, [chart, frame, outcome, live])
  // Com a música parada nada mais redesenha: a escolha precisa aparecer na hora.
  useEffect(() => redesenha.current(), [jeito, s.playing])
  return <canvas ref={ref} role="img" aria-label="Pista com as próximas notas" />
}
