import { engine } from './engine'

/** Metrônomo pelo relógio do áudio. `onBeat` avisa na hora em que o clique soa. */
export class Metronome {
  private timer = 0
  private raf = 0
  private next = 0
  private n = 0
  private queue: { beat: number; at: number }[] = []
  constructor(public bpm: number, public beats: number, private onBeat: (beat: number) => void) {}

  get running() {
    return this.timer !== 0
  }
  start() {
    if (this.running) return
    engine.start()
    this.next = engine.now + 0.08
    this.n = 0
    this.timer = window.setInterval(() => {
      while (this.next < engine.now + 0.15) {
        // Voltando de aba em segundo plano, retoma do agora em vez de disparar cliques atrasados.
        if (this.next < engine.now - 0.1) this.next = engine.now
        const beat = this.n % this.beats
        engine.click(this.next, beat === 0)
        this.queue.push({ beat, at: this.next })
        this.next += 60 / this.bpm
        this.n++
      }
    }, 25)
    const show = () => {
      this.raf = requestAnimationFrame(show)
      while (this.queue.length && this.queue[0].at <= engine.now) this.onBeat(this.queue.shift()!.beat)
    }
    show()
  }
  stop() {
    clearInterval(this.timer)
    cancelAnimationFrame(this.raf)
    this.timer = 0
    this.queue = []
    this.onBeat(-1)
  }
}

/** Média dos últimos toques vira batidas por minuto. */
export function tapTempo() {
  let taps: number[] = []
  return (): number | null => {
    const now = performance.now()
    taps = [...taps.filter((t) => now - t < 3000), now].slice(-6)
    if (taps.length < 3) return null
    return Math.round(Math.min(240, Math.max(40, 60000 / ((taps[taps.length - 1] - taps[0]) / (taps.length - 1)))))
  }
}
