import { comprimento, espacoDoNome, seApresenta } from '../../../music/pista'
import { FINGER_COLORS } from '../../../three/fingers'
import { LANES, nomeia, seta, TEXTO, TITULO, V_COLOR, type Desenho } from './comum'

const AHEAD = 7
/** Até onde a pista passa da linha de toque, em tempos. */
const ATRAS = 0.42

/** Pista em perspectiva: cada corda é uma faixa e as notas vêm na direção de quem toca. */
function medidas(W: number, H: number) {
  const hit = H * 0.8
  const top = H * 0.03
  // No computador a pista cresce com a tela; a altura é que segura, para a perspectiva não achatar.
  const lane = Math.min(W * (W < 600 ? 0.113 : 0.125), Math.max(92, H * 0.2))
  // Escala 1 na linha de toque, diminuindo com a distância.
  const at = (ahead: number) => {
    const k = 1 / (1 + Math.max(-0.7, ahead) * 0.42)
    return { k, y: top + (hit - top) * k }
  }
  const X = (l: number, k: number) => W / 2 + (l - 2.5) * lane * k
  return { lane, at, X, far: at(AHEAD), near: at(-ATRAS) }
}

export const vertical: Desenho = {
  toque: (W, H, corda) => {
    const { X, at } = medidas(W, H)
    return [X(corda, 1), at(0).y]
  },
  brasas: (W, H) => {
    const { X, at, near } = medidas(W, H)
    const longe = at(2.6)
    return [
      ...[-0.7, 5.7].flatMap((l) => [
        { de: [X(l, near.k), near.y], ate: [X(l, at(0.8).k), at(0.8).y], peso: 1 },
        { de: [X(l, at(0.8).k), at(0.8).y], ate: [X(l, longe.k), longe.y], peso: 0.6 },
      ] as ReturnType<Desenho['brasas']>),
      { de: [X(-0.7, 1), at(0).y], ate: [X(5.7, 1), at(0).y], peso: 0.45 },
    ]
  },
  desenha: ({ g, W, H, beat, largada, now, chart, seen, rotulo, cores, fogo }) => {
    const { lane, at, X, far, near } = medidas(W, H)
    const quad = (l0: number, l1: number, a: typeof far, b: typeof far) => {
      g.beginPath()
      g.moveTo(X(l0, a.k), a.y)
      g.lineTo(X(l1, a.k), a.y)
      g.lineTo(X(l1, b.k), b.y)
      g.lineTo(X(l0, b.k), b.y)
      g.closePath()
    }
    const road = g.createLinearGradient(0, far.y, 0, near.y)
    road.addColorStop(0, 'rgb(43 50 80 / 0)')
    road.addColorStop(0.35, 'rgb(43 50 80 / 0.85)')
    road.addColorStop(1, '#12162a')
    quad(-0.7, 5.7, far, near)
    g.fillStyle = road
    g.fill()
    fogo.desenhaChamas(g, vertical.brasas(W, H), H)
    const { meter, events, beats } = chart
    const first = Math.ceil(beat)
    for (let b = first; b < beat + AHEAD; b++) {
      if (b < 0 || b > beats) continue
      const p = at(b - beat)
      g.strokeStyle = b % meter === 0 ? 'rgb(239 231 210 / 0.75)' : 'rgb(180 187 208 / 0.22)'
      g.lineWidth = (b % meter === 0 ? 3 : 1.5) * p.k
      g.globalAlpha = Math.min(1, (AHEAD - (b - beat)) / 2)
      g.beginPath()
      g.moveTo(X(-0.7, p.k), p.y)
      g.lineTo(X(5.7, p.k), p.y)
      g.stroke()
    }
    g.globalAlpha = 1
    for (let l = 0; l < 6; l++) {
      g.strokeStyle = l < 3 ? 'rgb(201 180 140 / 0.75)' : 'rgb(223 227 234 / 0.65)'
      g.lineWidth = 3.2 - l * 0.36
      g.beginPath()
      g.moveTo(X(l, far.k), far.y)
      g.lineTo(X(l, near.k), near.y)
      g.stroke()
    }
    // Trilhos de costura nas laterais.
    g.strokeStyle = '#d9a441'
    g.setLineDash([10, 7])
    g.lineDashOffset = -beat * 40
    g.lineWidth = 3
    for (const l of [-0.7, 5.7]) {
      g.beginPath()
      g.moveTo(X(l, far.k), far.y)
      g.lineTo(X(l, near.k), near.y)
      g.stroke()
    }
    g.setLineDash([])

    const target = at(0)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (let l = 0; l < 6; l++) {
      g.lineWidth = 4
      g.strokeStyle = 'rgb(239 231 210 / 0.9)'
      g.fillStyle = 'rgb(18 22 42 / 0.85)'
      g.beginPath()
      g.ellipse(X(l, 1), target.y, lane * 0.36, lane * 0.2, 0, 0, 7)
      g.fill()
      g.stroke()
      g.fillStyle = 'rgb(180 187 208 / 0.9)'
      g.font = `700 ${lane * 0.24}px ${TEXTO}`
      g.fillText(LANES[l], X(l, near.k), Math.min(H - 12, near.y - 4))
    }

    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i]
      const ahead = e.beat - beat
      if (ahead > AHEAD || e.beat < largada - 1e-6) continue
      const v = seen.get(i)
      const fadeIn = Math.min(1, (AHEAD - ahead) / 1.6)
      const flash = v ? Math.min(1, (now - v.at) / 380) : 0
      const full = seApresenta(events, i, meter)
      const ls = e.notes.map((n) => n.string)
      const lo = Math.min(...ls)
      const hi = Math.max(...ls)

      if (rotulo === 'nome' && e.chord && ls.length) {
        const fim = ahead + comprimento(e.dur)
        if (fim < -ATRAS) continue
        const a = at(Math.max(-ATRAS, ahead))
        const b = at(Math.min(AHEAD, fim))
        g.globalAlpha = Math.max(0, fadeIn * (v?.v === 'erro' ? 0.35 : v ? 0.75 : 0.95))
        g.fillStyle = v ? V_COLOR[v.v] : cores.get(e.chord)!
        quad(lo - 0.42, hi + 0.42, b, a)
        g.fill()
        // A face da frente dá espessura ao bloco e marca a hora exata de tocar.
        if (ahead > -ATRAS) {
          const grossura = lane * 0.09 * a.k
          const x = X(lo - 0.42, a.k)
          const w = X(hi + 0.42, a.k) - x
          g.fillRect(x, a.y, w, grossura)
          g.fillStyle = 'rgb(0 0 0 / 0.35)'
          g.fillRect(x, a.y, w, grossura)
        }
        if (v && v.v !== 'erro' && flash < 1) {
          g.globalAlpha = 0.7 * (1 - flash)
          g.fillStyle = '#fff'
          quad(lo - 0.42, hi + 0.42, b, a)
          g.fill()
        }
        // Só o começo do bloco leva a seta: numa batida longa, o meio dela ainda está longe.
        const frente = Math.min(1, fim - ahead)
        if (ahead + frente / 2 < -ATRAS * 0.6) continue
        const meio = at(ahead + frente / 2)
        const alto = at(ahead).y - at(ahead + frente).y
        g.globalAlpha = Math.max(0, fadeIn * (v?.v === 'erro' ? 0.45 : 1))
        if (e.stroke) seta(g, X(hi, meio.k), meio.y, Math.min(lane * 0.42 * meio.k, alto * 0.62), e.stroke)
        if (full) {
          // O nome pode subir pelos blocos seguintes, que são do mesmo acorde. De longe, é isso que o deixa legível.
          const p = at(ahead)
          const tam = Math.min(lane * 0.66 * p.k, (p.y - at(ahead + espacoDoNome(events, i, meter)).y) * 0.95)
          nomeia(g, e.chord, X((lo + hi) / 2 - (e.stroke ? 0.3 : 0), meio.k), Math.min(meio.y, p.y - tam * 0.48), tam, (hi - lo + 0.7 - (e.stroke ? 0.9 : 0)) * lane * meio.k)
        }
        continue
      }

      if (ahead < -0.5) continue
      const p = at(v && v.v !== 'erro' ? Math.max(0, ahead) : ahead)
      g.globalAlpha = Math.max(0, fadeIn * (v ? (v.v === 'erro' ? 0.28 : 1 - flash) : 1))
      const r = lane * 0.4 * p.k * (v && v.v !== 'erro' ? 1 + flash * 0.7 : 1)
      if (e.notes.length > 1) {
        g.fillStyle = v ? V_COLOR[v.v] : e.stroke === 'u' ? 'rgb(155 107 255 / 0.85)' : 'rgb(239 231 210 / 0.85)'
        const h = lane * (full ? 0.13 : 0.2) * p.k
        g.beginPath()
        g.roundRect(X(lo, p.k) - r * 0.9, p.y - h / 2, X(hi, p.k) - X(lo, p.k) + r * 1.8, h, h / 2)
        g.fill()
      }
      if (full) for (const n of e.notes) {
        const x = X(n.string, p.k)
        const color = v ? V_COLOR[v.v] : FINGER_COLORS[n.finger]
        g.fillStyle = 'rgb(0 0 0 / 0.45)'
        g.beginPath()
        g.ellipse(x, p.y + r * 0.26, r, r * 0.6, 0, 0, 7)
        g.fill()
        g.fillStyle = color
        g.beginPath()
        g.ellipse(x, p.y - r * 0.08, r, r * 0.6, 0, 0, 7)
        g.fill()
        g.strokeStyle = 'rgb(255 255 255 / 0.5)'
        g.lineWidth = 2 * p.k
        g.beginPath()
        g.ellipse(x, p.y - r * 0.14, r * 0.8, r * 0.44, 0, 3.4, 6)
        g.stroke()
        g.fillStyle = '#161a29'
        g.font = `800 ${r * 0.86}px ${TEXTO}`
        g.fillText(String(n.fret), x, p.y - r * 0.02)
      }
      if (full && e.chord) {
        g.fillStyle = '#efe7d2'
        g.textAlign = 'right'
        g.font = `650 ${lane * 0.62 * p.k}px ${TITULO}`
        g.fillText(e.chord, X(-0.95, p.k), p.y)
        g.textAlign = 'center'
      }
    }
    g.globalAlpha = 1
    // Os blocos passam por cima dos aros: a linha de toque precisa continuar à vista.
    if (rotulo === 'nome') {
      g.strokeStyle = 'rgb(239 231 210 / 0.9)'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(X(-0.7, 1), target.y)
      g.lineTo(X(5.7, 1), target.y)
      g.stroke()
    }
  },
}
