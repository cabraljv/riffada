import { chordTones, INTERVALS, parseChordName, freqToMidi } from '../music/theory'

export const rms = (x: Float32Array) => {
  let s = 0
  for (let i = 0; i < x.length; i++) s += x[i] * x[i]
  return Math.sqrt(s / x.length)
}

/** Afinação de uma nota só (YIN). Devolve null se não houver nota clara. */
export function detectPitch(x: Float32Array, rate: number): { freq: number; clarity: number } | null {
  if (rms(x) < 0.004) return null
  const maxLag = Math.min(Math.floor(rate / 60), Math.floor(x.length / 2) - 1)
  const minLag = Math.floor(rate / 1100)
  const w = Math.min(x.length - maxLag, 2048)
  const d = new Float32Array(maxLag + 1)
  let sum = 0
  d[0] = 1
  for (let lag = 1; lag <= maxLag; lag++) {
    let acc = 0
    for (let i = 0; i < w; i++) {
      const diff = x[i] - x[i + lag]
      acc += diff * diff
    }
    sum += acc
    d[lag] = sum ? (acc * lag) / sum : 1
  }
  let lag = -1
  for (let i = minLag; i < maxLag; i++) {
    if (d[i] < 0.16) {
      while (i + 1 < maxLag && d[i + 1] < d[i]) i++
      lag = i
      break
    }
  }
  if (lag < 1) return null
  const [a, b, c] = [d[lag - 1], d[lag], d[lag + 1]]
  const den = a - 2 * b + c
  const shift = den ? (0.5 * (a - c)) / den : 0
  return { freq: rate / (lag + shift), clarity: 1 - b }
}

/** Módulo do espectro com janela de Hann. O tamanho precisa ser potência de 2. */
export function spectrum(x: Float32Array, hann = true): Float32Array {
  const n = x.length
  const re = new Float32Array(n)
  const im = new Float32Array(n)
  const bits = Math.log2(n)
  for (let i = 0; i < n; i++) {
    let r = 0
    for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b)
    re[r] = hann ? x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))) : x[i]
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2
    const step = (-2 * Math.PI) / size
    for (let k = 0; k < half; k++) {
      const c = Math.cos(step * k)
      const s = Math.sin(step * k)
      for (let i = k; i < n; i += size) {
        const j = i + half
        const tr = re[j] * c - im[j] * s
        const ti = re[j] * s + im[j] * c
        re[j] = re[i] - tr
        im[j] = im[i] - ti
        re[i] += tr
        im[i] += ti
      }
    }
  }
  return Float32Array.from({ length: n / 2 }, (_, i) => Math.hypot(re[i], im[i]))
}

/** Energia por nota (C a B), só dos picos do espectro, normalizada. */
export const chroma = (x: Float32Array, rate: number) => chromaOf(spectrum(x), rate / x.length)

export function chromaOf(mag: Float32Array, hz: number): Float32Array {
  const out = new Float32Array(12)
  const lo = Math.ceil(75 / hz)
  const hi = Math.min(mag.length - 2, Math.floor(1000 / hz))
  let top = 0
  for (let i = lo; i <= hi; i++) top = Math.max(top, mag[i])
  for (let i = lo; i <= hi; i++) {
    if (mag[i] < top * 0.04 || mag[i] < mag[i - 1] || mag[i] < mag[i + 1]) continue
    const den = mag[i - 1] - 2 * mag[i] + mag[i + 1]
    const f = (i + (den ? (0.5 * (mag[i - 1] - mag[i + 1])) / den : 0)) * hz
    const midi = freqToMidi(f)
    const near = Math.round(midi)
    if (Math.abs(midi - near) > 0.4) continue
    // Raiz comprime a diferença entre cordas fortes e fracas; harmônicos agudos pesam menos.
    out[((near % 12) + 12) % 12] += Math.sqrt(mag[i] / top) * Math.min(1, 330 / f)
  }
  const norm = Math.hypot(...out) || 1
  return out.map((v) => v / norm)
}

const fit = (c: Float32Array, tones: number[]) => tones.reduce((s, t) => s + c[t], 0) / Math.sqrt(tones.length)

/** Quanto o som captado parece o acorde pedido, de 0 a 1. */
export function chordMatch(c: Float32Array, name: string): number {
  const chord = parseChordName(name)
  if (!chord) return 0
  const tones = chordTones(chord)
  const own = fit(c, tones)
  // Compara com os rivais: se outra tríade explica melhor o som, a nota cai.
  let rival = 0
  for (let root = 0; root < 12; root++) {
    for (const q of ['maj', 'm'] as const) {
      const t = INTERVALS[q].map((i) => (i + root) % 12)
      if (tones.every((x) => t.includes(x)) || t.every((x) => tones.includes(x))) continue
      rival = Math.max(rival, fit(c, t))
    }
  }
  const weakest = Math.min(...tones.map((t) => c[t]))
  const base = Math.min(1, Math.max(0, (own - 0.55) / 0.35))
  const margin = Math.min(1, Math.max(0, 0.5 + (own - rival) * 5))
  return base * margin * (weakest < 0.05 ? 0.6 : 1)
}
export const CHORD_OK = 0.5

/** Diferença em semitons para a nota pedida, aceitando erro de oitava do detector. */
export function noteDistance(freq: number, midi: number): number {
  const diff = freqToMidi(freq) - midi
  const folded = Math.abs(((diff % 12) + 18) % 12 - 6)
  return Math.abs(diff) <= 12.6 ? folded : 12
}

/**
 * Percebe cada palhetada. O volume sozinho não basta: com distorção ele quase não muda,
 * então também olha quanto o espectro ganhou de energia nova desde o quadro anterior.
 */
export class OnsetDetector {
  private slow = 0
  private last = -1
  private prev: Float32Array | null = null
  private mean = 0
  private dev = 0
  private armed = true
  /** O quanto o som mudou nos últimos blocos, para saber o que é normal neste trecho. */
  private ultimos: number[] = []

  /** `block` são as 1024 amostras mais recentes. */
  feed(block: Float32Array, at: number): boolean {
    const level = rms(block)
    const mag = spectrum(block)
    let flux = 0
    let total = 0
    const top = Math.min(mag.length, 220)
    for (let i = 2; i < top; i++) {
      const v = Math.log1p(mag[i] * 4)
      if (this.prev) flux += Math.max(0, v - this.prev[i])
      total += v
      mag[i] = v
    }
    this.prev = mag
    const rel = total > 1 ? flux / total : 0
    const loud = level > 0.006
    const rise = level > this.slow * 1.55
    // Acorde longo morrendo faz as cordas baterem entre si e parece palhetada nova: sem o volume subir, exige mais.
    const burst = rel > Math.max(level > this.slow * 1.02 ? 0.16 : 0.2, this.mean + 3.2 * this.dev)
    // Trecho cheio de notas sobe a média e deixaria o ouvido surdo justo nele. O dobro do normal recente também é
    // palhetada, desde que o volume não esteja caindo.
    const normal = [...this.ultimos].sort((a, b) => a - b)[this.ultimos.length >> 1] ?? 0
    const salto = rel > Math.max(0.16, 2 * normal) && level > this.slow * 0.94
    const hit = loud && this.armed && at - this.last > 0.085 && (burst || salto || (rise && rel > 0.1))
    if (hit) {
      this.last = at
      this.armed = false
    } else if (rel < Math.max(0.15, this.mean + this.dev)) this.armed = true
    this.ultimos = [...this.ultimos, rel].slice(-9)
    // O chiado antes da primeira nota muda o tempo todo: aprender com ele deixaria o ouvido surdo no começo.
    if (loud) {
      const err = Math.abs(rel - this.mean)
      this.mean += (Math.min(rel, 0.3) - this.mean) * 0.08
      this.dev += (Math.min(err, 0.2) - this.dev) * 0.08
    }
    this.slow += (level - this.slow) * (level > this.slow ? 0.5 : 0.12)
    return hit
  }
}

const FFT = 8192
/** Espectro de um trecho de qualquer tamanho até 8192, na mesma escala para poder comparar. */
export function snapshot(x: Float32Array): Float32Array {
  const pad = new Float32Array(FFT)
  const n = Math.min(FFT, x.length)
  const from = x.length - n
  for (let i = 0; i < n; i++) pad[i] = (x[from + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))) * 4) / n
  return spectrum(pad, false)
}

/** Quanta energia existe na série harmônica da nota, tolerando ±20 centésimos de afinação. */
export function salience(mag: Float32Array, rate: number, midi: number): number {
  let best = 0
  for (const cents of [-20, 0, 20]) {
    const f0 = (440 * 2 ** ((midi + cents / 100 - 69) / 12) * FFT) / rate
    let s = 0
    for (let h = 1; h <= 9; h++) {
      const at = f0 * h
      const i = Math.floor(at)
      if (i + 1 >= mag.length) break
      const v = mag[i] + (mag[i + 1] - mag[i]) * (at - i)
      s += Math.sqrt(Math.max(0, v)) / h ** 0.35
    }
    best = Math.max(best, s)
  }
  return best
}

/** Quanto a nota esperada precisa superar as vizinhas. */
const CLEAR = 1.12
/** Só o que apareceu de novo entre dois espectros. */
export const gained = (before: Float32Array, after: Float32Array) => after.map((v, i) => Math.max(0, v - before[i] * 1.05))
export const SNAP = FFT

const LOW = 38
const HIGH = 88
/**
 * Qual nota acabou de nascer? Subtrai o que já soava antes da palhetada, para que
 * cordas ainda vibrando não confundam. Devolve null se quase nada mudou.
 */
export function newborn(before: Float32Array, after: Float32Array, rate: number, expected: number, repeated: boolean): { ok: boolean; midi: number } | null {
  const diff = gained(before, after)
  const energy = (m: Float32Array) => m.reduce((s, v) => s + v * v, 0)
  const total = energy(after)
  if (total < 1e-7) return null
  const fresh = energy(diff) / total
  const near = (m: Float32Array) => {
    const own = salience(m, rate, expected)
    let rival = 0
    for (let d = -6; d <= 6; d++) if (d) rival = Math.max(rival, salience(m, rate, expected + d))
    return own / (rival || 1e-9)
  }
  // Repetir a mesma nota quase não cria energia nova: aí vale o que está soando.
  if (fresh < 0.08) return repeated && near(after) > CLEAR ? { ok: true, midi: expected } : null
  if (near(diff) > CLEAR) return { ok: true, midi: expected }
  let midi = expected
  let top = 0
  for (let m = LOW; m <= HIGH; m++) {
    const s = salience(diff, rate, m)
    if (s > top) {
      top = s
      midi = m
    }
  }
  // Bater de novo na mesma corda às vezes só reforça o 3º ou o 6º harmônico, uma quinta acima em outra oitava.
  if (repeated && [19, 31].includes(midi - expected) && near(after) > CLEAR) return { ok: true, midi: expected }
  return { ok: ((midi - expected) % 12 + 12) % 12 === 0, midi }
}

/** Confere uma nota por vez, mesmo com as outras cordas ainda soando. */
export class NoteEar {
  private born = -1
  private before: Float32Array | null = null
  private votes = 0
  private last = ''

  feed(f: { samples: Float32Array; rate: number; onset: boolean; at: number }, expected: number): { ok: boolean; midi: number } | null {
    if (f.onset) {
      this.born = f.at
      this.before = snapshot(f.samples.subarray(0, f.samples.length - Math.round(f.rate * 0.028)))
      this.votes = 0
    }
    const since = f.at - this.born
    if (!this.before || since < 0.09 || since > 0.6) return null
    const span = Math.min(f.samples.length, Math.round(since * f.rate))
    const n = newborn(this.before, snapshot(f.samples.subarray(f.samples.length - span)), f.rate, expected, true)
    if (!n) return null
    const key = n.ok ? 'ok' : String(n.midi % 12)
    this.votes = key === this.last ? this.votes + 1 : 1
    this.last = key
    if (this.votes < 3) return null
    this.before = null
    return n
  }
}
