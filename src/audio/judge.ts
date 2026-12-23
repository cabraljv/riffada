import { noteMidi, type ChartEvent } from '../music/chart'
import { CHORD_OK, chordMatch, chroma, detectPitch, noteDistance } from './detect'

export type Verdict = 'otimo' | 'bom' | 'erro'
export type Tally = { otimo: number; bom: number; erro: number; combo: number; melhor: number }
export const EMPTY_TALLY: Tally = { otimo: 0, bom: 0, erro: 0, combo: 0, melhor: 0 }

export const WINDOW = 0.17
const GREAT = 0.075

/** Compara o que a pessoa toca com o tempo de cada evento do chart. */
export class Judge {
  private verdicts: (Verdict | undefined)[]
  private onsets: (number | undefined)[]
  tally: Tally = { ...EMPTY_TALLY }
  /**
   * `timeOf` recebe o índice do evento e devolve o horário dele em segundos.
   * `lag` é o atraso inicial do aparelho (fone Bluetooth passa fácil de 100 ms).
   */
  constructor(private events: ChartEvent[], private timeOf: (i: number) => number, private onVerdict: (i: number, v: Verdict) => void, private lag = 0) {
    this.verdicts = Array(events.length)
    this.onsets = Array(events.length)
  }

  private settle(i: number, v: Verdict) {
    if (this.verdicts[i]) return
    this.verdicts[i] = v
    const t = this.tally
    const combo = v === 'erro' ? 0 : t.combo + 1
    this.tally = { ...t, [v]: t[v] + 1, combo, melhor: Math.max(t.melhor, combo) }
    this.onVerdict(i, v)
  }

  private nearest(at: number, free: (i: number) => boolean) {
    let best = -1
    let dist = WINDOW
    for (let i = 0; i < this.events.length; i++) {
      const d = Math.abs(this.timeOf(i) - at)
      if (free(i) && d <= dist) {
        best = i
        dist = d
      }
    }
    return best
  }

  /** Toque na tela ou tecla: só o tempo conta. */
  tap(at: number) {
    const heard = at - this.lag
    const i = this.nearest(heard, (k) => !this.verdicts[k])
    if (i < 0) return
    this.settle(i, Math.abs(this.timeOf(i) - heard) <= GREAT ? 'otimo' : 'bom')
    this.learn(heard - this.timeOf(i))
  }

  private learn(off: number) {
    this.lag = Math.min(0.35, Math.max(-0.02, this.lag + off * 0.25))
  }

  /** Ataque ouvido no microfone. O atraso que sobra é aprendido aos poucos. */
  onset(at: number) {
    const heard = at - this.lag
    const i = this.nearest(heard, (k) => !this.verdicts[k] && this.onsets[k] === undefined)
    if (i < 0) return
    const off = heard - this.timeOf(i)
    this.onsets[i] = off
    this.learn(off)
  }

  /** Som captado agora: confere se a nota ou o acorde do evento atual está soando. */
  hear(samples: Float32Array, rate: number, now: number) {
    for (let i = 0; i < this.events.length; i++) {
      const off = this.onsets[i]
      if (off === undefined || this.verdicts[i]) continue
      const since = now - this.lag - this.timeOf(i)
      if (since < 0.07) continue
      if (matches(this.events[i], samples, rate)) this.settle(i, Math.abs(off) <= GREAT ? 'otimo' : 'bom')
    }
  }

  /** Eventos que passaram sem resposta viram erro. */
  expire(now: number, grace = WINDOW) {
    for (let i = 0; i < this.events.length; i++) {
      if (!this.verdicts[i] && now - this.lag - this.timeOf(i) > grace) this.settle(i, 'erro')
    }
  }

  get score() {
    const { otimo, bom, erro } = this.tally
    const n = otimo + bom + erro
    return n ? (otimo + bom * 0.7) / n : 0
  }
}

export function matches(e: ChartEvent, samples: Float32Array, rate: number): boolean {
  if (e.chord) return chordMatch(chroma(samples, rate), e.chord) >= CHORD_OK * 0.7
  if (e.notes.length === 1) {
    const p = detectPitch(samples.subarray(samples.length - 4096), rate)
    // Bend termina dois semitons acima da casa apertada.
    return !!p && (noteDistance(p.freq, noteMidi(e.notes[0])) < 0.6 || (e.tech === 'b' && noteDistance(p.freq, noteMidi(e.notes[0]) + 2) < 0.9))
  }
  const c = chroma(samples, rate)
  const want = [...new Set(e.notes.map((n) => noteMidi(n) % 12))]
  return want.reduce((s, n) => s + c[n], 0) / Math.sqrt(want.length) > 0.7
}
