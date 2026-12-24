/** A line of stitching across the page. While someone plays, it turns into the string that is ringing. */
export class Wave {
  private g: CanvasRenderingContext2D
  private samples: Float32Array | null = null
  /** The loudest recent sound, so that a quiet guitar also draws a tall wave. */
  private peak = 0.02

  constructor(private canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d')!
    new ResizeObserver(() => this.draw()).observe(canvas)
  }

  show(samples: Float32Array | null) {
    this.samples = samples
    this.draw()
  }

  private draw() {
    const { g, canvas, samples } = this
    const d = Math.min(devicePixelRatio, 2)
    const [W, H] = [canvas.clientWidth, canvas.clientHeight]
    if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) {
      canvas.width = Math.round(W * d)
      canvas.height = Math.round(H * d)
    }
    g.setTransform(d, 0, 0, d, 0, 0)
    g.clearRect(0, 0, W, H)
    g.lineWidth = 3
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.strokeStyle = '#d9a441'
    g.setLineDash(samples ? [] : [11, 9])
    g.beginPath()
    if (!samples) {
      g.moveTo(0, H / 2)
      g.lineTo(W, H / 2)
      g.stroke()
      return
    }
    const span = Math.min(2400, samples.length / 2)
    // It always starts where the sound crosses zero on the way up, so the drawing holds still.
    let from = samples.length - span - 1
    while (from > samples.length - span - 1500 && !(samples[from] <= 0 && samples[from + 1] > 0)) from--
    let loud = 0
    for (let i = from; i < from + span; i++) loud = Math.max(loud, Math.abs(samples[i]))
    this.peak = Math.max(0.008, loud, this.peak * 0.985)
    const tall = (H * 0.46) / this.peak
    for (let i = 0; i <= span; i += 3) {
      const x = i / span
      // Tied at both ends, like a string.
      const y = H / 2 - samples[from + i] * tall * Math.min(1, x * 9, (1 - x) * 9)
      if (i) g.lineTo(x * W, y)
      else g.moveTo(0, y)
    }
    g.stroke()
  }
}
