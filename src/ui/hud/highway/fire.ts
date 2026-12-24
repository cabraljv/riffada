type Particle = { x: number; y: number; vx: number; vy: number; age: number; duration: number; r: number; color: string }
/** A stretch of edge that burns. `weight` is how strong the fire is there. */
export type Ember = { from: [number, number]; to: [number, number]; weight: number }

const HEAT = ['#fff0a8', '#ffb02e', '#ff5a1f', '#b3201a']
const MAX_FLAMES = 900
const between = (a: number, b: number) => a + Math.random() * (b - a)

const blobs = new Map<string, HTMLCanvasElement>()
/** A blob of light drawn ahead of time: hundreds of gradients per frame would be too heavy. */
function blob(color: string) {
  const ready = blobs.get(color)
  if (ready) return ready
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const light = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  light.addColorStop(0, color)
  light.addColorStop(0.35, `${color}99`)
  light.addColorStop(1, `${color}00`)
  g.fillStyle = light
  g.fillRect(0, 0, 64, 64)
  blobs.set(color, c)
  return c
}

/** The fire of a perfect streak and the sparks of each hit. Decoration only: the judge's count decides whether it is lit. */
export class Fire {
  /** From 0 (out) to 1. Rises and falls gradually. */
  strength = 0
  flames: Particle[] = []
  sparks: Particle[] = []

  get alive() {
    return this.strength > 0 || this.flames.length > 0 || this.sparks.length > 0
  }

  putOut() {
    this.strength = 0
    this.flames = []
    this.sparks = []
  }

  /** Moves `dt` seconds ahead. With `still`, the fire is only a glow on the edges, for those who prefer less motion. */
  advance(dt: number, lit: boolean, embers: Ember[], H: number, still = false) {
    this.strength = Math.min(1, Math.max(0, this.strength + (lit ? dt / 0.5 : -dt / 0.4)))
    const move = (p: Particle) => {
      p.age += dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      return p.age < p.duration
    }
    this.flames = this.flames.filter(move)
    for (const p of this.sparks) p.vy += H * 2.2 * dt
    this.sparks = this.sparks.filter(move)
    if (still || !lit) return
    for (const { from, to, weight } of embers) {
      const n = Math.hypot(to[0] - from[0], to[1] - from[1]) / H * 260 * weight * this.strength * dt
      for (let k = Math.floor(n + Math.random()); k > 0 && this.flames.length < MAX_FLAMES; k--) {
        const t = Math.random()
        this.flames.push({
          x: from[0] + (to[0] - from[0]) * t, y: from[1] + (to[1] - from[1]) * t,
          vx: between(-0.05, 0.05) * H, vy: -between(0.1, 0.42) * H * weight, age: 0, duration: between(0.35, 0.85), r: between(0.035, 0.085) * H * weight, color: '',
        })
      }
    }
  }

  /** Bursts at the point where the note was played. */
  burst(x: number, y: number, H: number, color: string, howMany: number) {
    for (let k = 0; k < howMany; k++) {
      const a = between(-Math.PI * 1.1, Math.PI * 0.1)
      const v = between(0.3, 1.1) * H
      const [vx, vy] = [Math.cos(a) * v, Math.sin(a) * v]
      // Born a little away from the center: all of them at the same point would be a smudge over the note.
      this.sparks.push({ x: x + vx * 0.06, y: y + vy * 0.06, vx, vy, age: 0, duration: between(0.22, 0.5), r: between(0.004, 0.009) * H, color: k % 3 ? color : HEAT[0] })
    }
  }

  /** Goes behind the notes: the fire must not hide what is coming up. */
  drawFlames(g: CanvasRenderingContext2D, embers: Ember[], H: number) {
    if (!this.strength && !this.flames.length) return
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.lineCap = 'round'
    for (const { from, to, weight } of embers) {
      for (const [w, a] of [[0.09, 0.14], [0.045, 0.25], [0.012, 0.8]]) {
        g.globalAlpha = a * this.strength * weight
        g.strokeStyle = w < 0.02 ? HEAT[1] : HEAT[2]
        g.lineWidth = w * H
        g.beginPath()
        g.moveTo(...from)
        g.lineTo(...to)
        g.stroke()
      }
    }
    for (const p of this.flames) {
      const t = p.age / p.duration
      const r = p.r * (1 - t * 0.65)
      g.globalAlpha = (1 - t) * 0.5
      g.drawImage(blob(HEAT[Math.min(3, Math.floor(t * 4))]), p.x - r, p.y - r * 2, r * 2, r * 4)
    }
    g.restore()
  }

  drawSparks(g: CanvasRenderingContext2D) {
    if (!this.sparks.length) return
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.lineCap = 'round'
    for (const p of this.sparks) {
      g.globalAlpha = 1 - p.age / p.duration
      g.strokeStyle = p.color
      g.lineWidth = p.r
      g.beginPath()
      g.moveTo(p.x, p.y)
      g.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035)
      g.stroke()
    }
    g.restore()
  }
}
