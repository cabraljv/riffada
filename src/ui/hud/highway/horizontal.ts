import { blockLength, nameSpace, minDistance, showsName } from '../../../music/highway'
import * as say from '../../../i18n/say'
import type { ChartEvent } from '../../../music/chart'
import { FINGER_COLORS } from '../../../three/fingers'
import { LANES, writeName, arrow, TEXT_FONT, V_COLOR, type HighwayStyle } from './shared'

/** The highway lying down, like a tab: high E on top, low E at the bottom, and the notes come from the right. */
export function metrics(W: number, H: number, smallest = 1) {
  const top = H * 0.15
  const gap = (H * 0.76) / 6
  const Y = (string: number) => top + gap * (5.5 - string)
  const hit = Math.max(W * 0.16, 74)
  const fitsCount = W - hit
  const bolt = gap * 0.44
  // Fast notes spread the highway out so they do not overlap, but at least two and a half beats always stay in sight.
  const perBeat = Math.min(fitsCount / 2.5, Math.max(fitsCount / (W < 600 ? 4 : 8), (bolt * 2.1) / smallest))
  return { top, base: top + gap * 6, gap, bolt: Math.min(bolt, Math.max(10, perBeat * smallest * 0.48)), Y, hit, perBeat, ahead: fitsCount / perBeat }
}

const smallest = new WeakMap<ChartEvent[], number>()
/** The calculation goes through the whole song: once per song is enough. */
function smallestOf(events: ChartEvent[]) {
  const ready = smallest.get(events) ?? minDistance(events)
  smallest.set(events, ready)
  return ready
}

export const horizontal: HighwayStyle = {
  hitPoint: (W, H, string) => {
    const m = metrics(W, H)
    return [m.hit, m.Y(string)]
  },
  embers: (W, H) => {
    const { top, base, hit } = metrics(W, H)
    return [
      { from: [0, top], to: [W, top], weight: 0.6 },
      { from: [0, base], to: [W, base], weight: 0.6 },
      { from: [hit, base], to: [hit, top], weight: 0.8 },
    ]
  },
  draw: ({ g, W, H, beat, startBeat, now, chart, seen, label, colors, fire }) => {
    const { meter, events, beats } = chart
    const { top, base, gap, bolt, Y, hit, perBeat, ahead: AHEAD } = metrics(W, H, smallestOf(events))
    const x = (ahead: number) => hit + ahead * perBeat
    const depth = g.createLinearGradient(0, top, 0, base)
    depth.addColorStop(0, '#2b3250')
    depth.addColorStop(1, '#171b31')
    g.fillStyle = depth
    g.fillRect(0, top, W, base - top)
    fire.drawFlames(g, horizontal.embers(W, H), H)
    // What has gone by gets darker: the eye goes to what is coming.
    g.fillStyle = 'rgb(8 9 17 / 0.4)'
    g.fillRect(0, top, hit, base - top)

    for (let b = Math.max(0, Math.ceil(beat - hit / perBeat)); b <= Math.min(beats, beat + AHEAD); b++) {
      const strong = b % meter === 0
      g.strokeStyle = strong ? 'rgb(239 231 210 / 0.6)' : 'rgb(180 187 208 / 0.18)'
      g.lineWidth = strong ? 3 : 1.5
      g.beginPath()
      g.moveTo(x(b - beat), top)
      g.lineTo(x(b - beat), base)
      g.stroke()
    }
    for (let l = 0; l < 6; l++) {
      g.strokeStyle = l < 3 ? 'rgb(201 180 140 / 0.8)' : 'rgb(223 227 234 / 0.65)'
      g.lineWidth = 3.6 - l * 0.4
      g.beginPath()
      g.moveTo(0, Y(l))
      g.lineTo(W, Y(l))
      g.stroke()
    }
    g.strokeStyle = '#d9a441'
    g.lineWidth = 3
    g.setLineDash([10, 7])
    // The stitching moves along with the notes.
    g.lineDashOffset = beat * perBeat
    for (const y of [top, base]) {
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(W, y)
      g.stroke()
    }
    g.setLineDash([])

    const playLine = (width: number) => {
      g.strokeStyle = '#efe7d2'
      g.lineWidth = width
      g.beginPath()
      g.moveTo(hit, top - gap * 0.12)
      g.lineTo(hit, base + gap * 0.12)
      g.stroke()
    }
    playLine(5)
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    for (let l = 0; l < 6; l++) {
      g.lineWidth = 3
      g.fillStyle = 'rgb(18 22 42 / 0.9)'
      g.beginPath()
      g.ellipse(hit, Y(l), bolt * 0.62, bolt * 0.62, 0, 0, 7)
      g.fill()
      g.stroke()
    }

    const names: (() => void)[] = []
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i]
      const ahead = e.beat - beat
      const end = ahead + blockLength(e.dur)
      if (ahead > AHEAD + 0.5 || e.beat < startBeat - 1e-6 || !e.notes.length || x(end) < -gap) continue
      const v = seen.get(i)
      const flash = v && v.v !== 'miss' ? Math.min(1, (now - v.at) / 380) : 1
      const full = showsName(events, i, meter)
      const ls = e.notes.map((n) => n.string)
      const lo = Math.min(...ls)
      const hi = Math.max(...ls)
      // Gone by with no outcome: either nobody is judging, or it is still on its way.
      const alpha = v?.v === 'miss' ? 0.4 : v ? 0.8 : ahead < -0.3 ? 0.5 : 1
      const X = x(ahead)
      g.globalAlpha = alpha

      if (label === 'name' && e.chord) {
        const w = x(end) - X
        const [y0, y1] = [Y(hi) - gap * 0.44, Y(lo) + gap * 0.44]
        const corner = Math.min(gap * 0.2, w / 3)
        g.fillStyle = v ? V_COLOR[v.v] : colors.get(e.chord)!
        g.beginPath()
        g.roundRect(X, y0, w, y1 - y0, corner)
        g.fill()
        g.fillStyle = 'rgb(255 255 255 / 0.45)'
        g.beginPath()
        g.roundRect(X, y0, Math.min(w, gap * 0.11), y1 - y0, corner)
        g.fill()
        if (flash < 1) {
          g.globalAlpha = 0.7 * (1 - flash)
          g.fillStyle = '#fff'
          g.beginPath()
          g.roundRect(X, y0, w, y1 - y0, corner)
          g.fill()
        }
        g.globalAlpha = alpha
        if (e.stroke) arrow(g, X + Math.min(w, gap * 1.4) / 2, Y(lo), Math.min(gap * 0.56, w * 0.7), e.stroke)
        // Last of all: the name may run over the next block of the same chord.
        if (full) names.push(() => {
          g.globalAlpha = alpha
          g.textAlign = 'left'
          const rows = Math.max(1, hi - lo - (e.stroke ? 1 : 0))
          writeName(g, say.chord(e.chord!), X + gap * 0.24, (Y(hi) + Y(e.stroke ? Math.min(hi, lo + 1) : lo)) / 2, gap * Math.min(1.35, 0.6 + rows * 0.4), nameSpace(events, i, meter) * perBeat - gap * 0.4)
          g.textAlign = 'center'
        })
        continue
      }

      const r = bolt * (1 + 0.5 * (1 - flash))
      if (ls.length > 1) {
        g.fillStyle = v ? V_COLOR[v.v] : e.stroke === 'u' ? 'rgb(155 107 255 / 0.85)' : 'rgb(239 231 210 / 0.85)'
        const w = bolt * (full ? 0.36 : 0.5)
        g.beginPath()
        g.roundRect(X - w / 2, Y(hi) - bolt * 0.9, w, Y(lo) - Y(hi) + bolt * 1.8, w / 2)
        g.fill()
        if (e.stroke) arrow(g, X, (base + H) / 2, Math.min(bolt * 1.2, (H - base) * 0.7), e.stroke, '#b4bbd0')
      }
      if (full) for (const n of e.notes) {
        const color = v ? V_COLOR[v.v] : FINGER_COLORS[n.finger]
        const y = Y(n.string)
        // The trail says how long the note lasts.
        if (!e.chord && x(end) - X > bolt * 1.3) {
          g.globalAlpha = alpha * 0.45
          g.fillStyle = color
          g.beginPath()
          g.roundRect(X, y - bolt * 0.36, x(end) - X, bolt * 0.72, bolt * 0.36)
          g.fill()
          g.globalAlpha = alpha
        }
        g.fillStyle = 'rgb(0 0 0 / 0.45)'
        g.beginPath()
        g.ellipse(X, y + r * 0.14, r, r, 0, 0, 7)
        g.fill()
        g.fillStyle = color
        g.beginPath()
        g.ellipse(X, y, r, r, 0, 0, 7)
        g.fill()
        g.fillStyle = '#161a29'
        g.font = `800 ${r * 1.25}px ${TEXT_FONT}`
        g.fillText(String(n.fret), X, y + r * 0.06)
      }
      if (full && e.chord) names.push(() => {
        g.globalAlpha = alpha
        writeName(g, say.chord(e.chord!), X, top / 2, Math.min(top * 0.8, gap), nameSpace(events, i, meter) * perBeat * 0.95)
      })
    }
    // The blocks go over the line, and the line is what says when to play.
    g.globalAlpha = 1
    if (label === 'name') playLine(4)
    names.forEach((f) => f())
    g.globalAlpha = 1

    // The letters stay on top of what has gone by.
    g.font = `750 ${Math.min(gap * 0.5, 26)}px ${TEXT_FONT}`
    for (let l = 0; l < 6; l++) {
      g.fillStyle = 'rgb(12 14 26 / 0.8)'
      g.beginPath()
      g.ellipse(gap * 0.5, Y(l), gap * 0.36, gap * 0.36, 0, 0, 7)
      g.fill()
      g.fillStyle = '#efe7d2'
      g.fillText(LANES[l], gap * 0.5, Y(l) + 1)
    }
  },
}
