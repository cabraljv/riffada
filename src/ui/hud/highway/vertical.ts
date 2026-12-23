import * as say from '../../../i18n/say'
import { blockLength, nameSpace, showsName } from '../../../music/highway'
import { FINGER_COLORS } from '../../../three/fingers'
import { LANES, writeName, arrow, TEXT_FONT, TITLE, V_COLOR, type HighwayStyle } from './shared'

const AHEAD = 7
/** How far the highway goes past the hit line, in beats. */
const BEHIND = 0.42

/** Highway in perspective: each string is a lane and the notes come toward the player. */
function metrics(W: number, H: number) {
  const hit = H * 0.8
  const top = H * 0.03
  // On a computer the highway grows with the screen; the height holds it back, so the perspective does not flatten.
  const lane = Math.min(W * (W < 600 ? 0.113 : 0.125), Math.max(92, H * 0.2))
  // Scale 1 at the hit line, shrinking with distance.
  const at = (ahead: number) => {
    const k = 1 / (1 + Math.max(-0.7, ahead) * 0.42)
    return { k, y: top + (hit - top) * k }
  }
  const X = (l: number, k: number) => W / 2 + (l - 2.5) * lane * k
  return { lane, at, X, far: at(AHEAD), near: at(-BEHIND) }
}

export const vertical: HighwayStyle = {
  hitPoint: (W, H, string) => {
    const { X, at } = metrics(W, H)
    return [X(string, 1), at(0).y]
  },
  embers: (W, H) => {
    const { X, at, near } = metrics(W, H)
    const farEdge = at(2.6)
    return [
      ...[-0.7, 5.7].flatMap((l) => [
        { from: [X(l, near.k), near.y], to: [X(l, at(0.8).k), at(0.8).y], weight: 1 },
        { from: [X(l, at(0.8).k), at(0.8).y], to: [X(l, farEdge.k), farEdge.y], weight: 0.6 },
      ] as ReturnType<HighwayStyle['embers']>),
      { from: [X(-0.7, 1), at(0).y], to: [X(5.7, 1), at(0).y], weight: 0.45 },
    ]
  },
  draw: ({ g, W, H, beat, startBeat, now, chart, seen, label, colors, fire }) => {
    const { lane, at, X, far, near } = metrics(W, H)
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
    fire.drawFlames(g, vertical.embers(W, H), H)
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
    // Rails of stitching on the sides.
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
      g.font = `700 ${lane * 0.24}px ${TEXT_FONT}`
      g.fillText(LANES[l], X(l, near.k), Math.min(H - 12, near.y - 4))
    }

    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i]
      const ahead = e.beat - beat
      if (ahead > AHEAD || e.beat < startBeat - 1e-6) continue
      const v = seen.get(i)
      const fadeIn = Math.min(1, (AHEAD - ahead) / 1.6)
      const flash = v ? Math.min(1, (now - v.at) / 380) : 0
      const full = showsName(events, i, meter)
      const ls = e.notes.map((n) => n.string)
      const lo = Math.min(...ls)
      const hi = Math.max(...ls)

      if (label === 'name' && e.chord && ls.length) {
        const end = ahead + blockLength(e.dur)
        if (end < -BEHIND) continue
        const a = at(Math.max(-BEHIND, ahead))
        const b = at(Math.min(AHEAD, end))
        g.globalAlpha = Math.max(0, fadeIn * (v?.v === 'miss' ? 0.35 : v ? 0.75 : 0.95))
        g.fillStyle = v ? V_COLOR[v.v] : colors.get(e.chord)!
        quad(lo - 0.42, hi + 0.42, b, a)
        g.fill()
        // The front face gives the block its thickness and marks the exact time to play.
        if (ahead > -BEHIND) {
          const thickness = lane * 0.09 * a.k
          const x = X(lo - 0.42, a.k)
          const w = X(hi + 0.42, a.k) - x
          g.fillRect(x, a.y, w, thickness)
          g.fillStyle = 'rgb(0 0 0 / 0.35)'
          g.fillRect(x, a.y, w, thickness)
        }
        if (v && v.v !== 'miss' && flash < 1) {
          g.globalAlpha = 0.7 * (1 - flash)
          g.fillStyle = '#fff'
          quad(lo - 0.42, hi + 0.42, b, a)
          g.fill()
        }
        // Only the start of the block gets the arrow: on a long strum, its middle is still far away.
        const front = Math.min(1, end - ahead)
        if (ahead + front / 2 < -BEHIND * 0.6) continue
        const middle = at(ahead + front / 2)
        const upper = at(ahead).y - at(ahead + front).y
        g.globalAlpha = Math.max(0, fadeIn * (v?.v === 'miss' ? 0.45 : 1))
        if (e.stroke) arrow(g, X(hi, middle.k), middle.y, Math.min(lane * 0.42 * middle.k, upper * 0.62), e.stroke)
        if (full) {
          // The name may climb over the next blocks, which are of the same chord. From afar, that is what keeps it readable.
          const p = at(ahead)
          const size = Math.min(lane * 0.66 * p.k, (p.y - at(ahead + nameSpace(events, i, meter)).y) * 0.95)
          writeName(g, say.chord(e.chord), X((lo + hi) / 2 - (e.stroke ? 0.3 : 0), middle.k), Math.min(middle.y, p.y - size * 0.48), size, (hi - lo + 0.7 - (e.stroke ? 0.9 : 0)) * lane * middle.k)
        }
        continue
      }

      if (ahead < -0.5) continue
      const p = at(v && v.v !== 'miss' ? Math.max(0, ahead) : ahead)
      g.globalAlpha = Math.max(0, fadeIn * (v ? (v.v === 'miss' ? 0.28 : 1 - flash) : 1))
      const r = lane * 0.4 * p.k * (v && v.v !== 'miss' ? 1 + flash * 0.7 : 1)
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
        g.font = `800 ${r * 0.86}px ${TEXT_FONT}`
        g.fillText(String(n.fret), x, p.y - r * 0.02)
      }
      if (full && e.chord) {
        g.fillStyle = '#efe7d2'
        g.textAlign = 'right'
        g.font = `650 ${lane * 0.62 * p.k}px ${TITLE}`
        g.fillText(say.chord(e.chord), X(-0.95, p.k), p.y)
        g.textAlign = 'center'
      }
    }
    g.globalAlpha = 1
    // The blocks go over the rings: the hit line has to stay in sight.
    if (label === 'name') {
      g.strokeStyle = 'rgb(239 231 210 / 0.9)'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(X(-0.7, 1), target.y)
      g.lineTo(X(5.7, 1), target.y)
      g.stroke()
    }
  },
}
