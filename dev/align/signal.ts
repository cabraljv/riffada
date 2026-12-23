/** Do áudio para números: ataques, batidas e quais notas soam em cada instante. Nada aqui é sorteado. */

export const RATE = 22050
/** Quadro dos ataques: 11,6 ms. */
export const STEP = 256
const WINDOW = 1024
/** Quadro das notas: janela longa para separar semitons no grave. */
const NOTE_STEP = 1024
const NOTE_WINDOW = 8192

/** FFT com tabelas prontas. Devolve sempre o mesmo vetor, que a próxima chamada reescreve. */
function createFFT(n: number) {
  const bits = Math.log2(n)
  const inv = Uint32Array.from({ length: n }, (_, i) => { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); return r })
  const cos = Float64Array.from({ length: n / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / n))
  const sin = Float64Array.from({ length: n / 2 }, (_, i) => -Math.sin((2 * Math.PI * i) / n))
  const hann = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n))
  const re = new Float64Array(n)
  const im = new Float64Array(n)
  const mag = new Float64Array(n / 2)
  return (x: Float32Array, from: number) => {
    for (let i = 0; i < n; i++) { re[inv[i]] = (x[from + i] ?? 0) * hann[i]; im[i] = 0 }
    for (let size = 2; size <= n; size *= 2) {
      const half = size / 2
      const step = n / size
      for (let i = 0; i < n; i += size) for (let k = 0; k < half; k++) {
        const a = i + k, b = a + half, c = cos[k * step], s = sin[k * step]
        const tr = re[b] * c - im[b] * s, ti = re[b] * s + im[b] * c
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti
      }
    }
    for (let i = 0; i < mag.length; i++) mag[i] = Math.hypot(re[i], im[i])
    return mag
  }
}

/** Quanto o som ganha de energia nova em cada quadro, por faixa de frequência. O quadro `i` é centrado em `i * PASSO`. */
export function onsets(x: Float32Array): Float32Array {
  const fft = createFFT(WINDOW)
  const n = Math.floor(x.length / STEP)
  // Faixas mais largas no agudo, como o ouvido.
  const edges = [1]
  while (edges[edges.length - 1] < WINDOW / 2) edges.push(Math.max(edges[edges.length - 1] + 1, Math.round(edges[edges.length - 1] * 1.18)))
  edges[edges.length - 1] = WINDOW / 2
  const bands = edges.length - 1
  let before = new Float64Array(bands)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const mag = fft(x, i * STEP - WINDOW / 2)
    const now = new Float64Array(bands)
    for (let f = 0; f < bands; f++) {
      let s = 0
      for (let b = edges[f]; b < edges[f + 1]; b++) s += mag[b]
      now[f] = Math.log1p(s)
      if (i) out[i] += Math.max(0, now[f] - before[f])
    }
    before = now
  }
  // Tira a média em volta (±0,5 s) e deixa a escala igual em qualquer volume.
  const r = Math.round((0.5 * RATE) / STEP)
  const prefix = new Float64Array(n + 1)
  out.forEach((v, i) => (prefix[i + 1] = prefix[i] + v))
  const cleaned = out.map((v, i) => { const a = Math.max(0, i - r), b = Math.min(n, i + r + 1); return Math.max(0, v - (prefix[b] - prefix[a]) / (b - a)) })
  const dp = Math.sqrt(cleaned.reduce((s, v) => s + v * v, 0) / (n || 1)) || 1
  return cleaned.map((v) => v / dp)
}

/** Andamentos prováveis, do mais forte ao mais fraco. Com `dica`, só perto dela, do dobro e da metade. */
export function tempos(o: Float32Array, tip?: number, howMany = 3): number[] {
  const q = (60 * RATE) / STEP
  const strength = new Map<number, number>()
  const ac = (lag: number) => { let s = 0; for (let i = lag; i < o.length; i++) s += o[i] * o[i - lag]; return s / (o.length - lag) }
  const cache = new Map<number, number>()
  const valueAt = (lag: number) => { const a = Math.floor(lag); const v = (l: number) => cache.get(l) ?? (cache.set(l, ac(l)), cache.get(l)!); return v(a) + (v(a + 1) - v(a)) * (lag - a) }
  const max = Math.min(o.length / 5, q / 40 * 4)
  for (let bpm = 50; bpm <= 240; bpm += 0.5) {
    const lag = q / bpm
    let s = 0
    // Os múltiplos afinam a medida: um erro pequeno no andamento cresce em 4 batidas.
    for (const m of [1, 2, 4]) if (lag * m < max) s += valueAt(lag * m) / 3
    const target = tip ? Math.min(...[1, 2, 0.5].map((k) => Math.abs(Math.log2(bpm / (tip * k))) + (k === 1 ? 0 : 0.05))) : Math.abs(Math.log2(bpm / 115)) / 6
    strength.set(bpm, s * Math.exp(-0.5 * (target / (tip ? 0.09 : 0.25)) ** 2))
  }
  const list = [...strength].sort((a, b) => b[1] - a[1])
  const out: number[] = []
  for (const [bpm] of list) {
    if (out.every((b) => Math.abs(Math.log2(b / bpm)) > 0.08)) out.push(bpm)
    if (out.length === howMany) break
  }
  return out
}

/** A sequência de batidas mais regular que passa pelos ataques mais fortes (programação dinâmica de Ellis). Em segundos. */
export function trackBeats(o: Float32Array, bpm: number, stiffness = 60, firmness = 6): number[] {
  const n = o.length
  // Passo local: começa constante e se ajusta ao que a primeira passada achou.
  let step = new Float64Array(n).fill((60 * RATE) / STEP / bpm)
  let marks: number[] = []
  const smooth = o.map((_v, i) => { let s = 0; for (let d = -3; d <= 3; d++) s += (o[i + d] ?? 0) * Math.exp(-0.5 * (d / 1.5) ** 2); return s })
  for (let pass = 0; pass < 2; pass++) {
    // Na segunda passada o andamento local já é conhecido: um ataque solto da voz não pode puxar a batida.
    const cost = pass ? stiffness * firmness : stiffness
    const total = new Float64Array(n)
    const cameFrom = new Int32Array(n).fill(-1)
    for (let i = 0; i < n; i++) {
      const p = step[i]
      let best = 0
      for (let j = Math.max(0, Math.round(i - p * 1.6)); j <= i - p * 0.6; j++) {
        const v = total[j] - cost * Math.log((i - j) / p) ** 2
        if (v > best || cameFrom[i] < 0) { best = v; cameFrom[i] = j }
      }
      total[i] = smooth[i] + best
    }
    const p = Math.round(step[n - 1])
    let end = n - 1
    for (let i = Math.max(0, n - p); i < n; i++) if (total[i] > total[end]) end = i
    marks = []
    for (let i = end; i >= 0; i = cameFrom[i]) marks.unshift(i)
    if (pass || marks.length < 12) break
    const fresh = new Float64Array(n)
    for (let k = 0; k < marks.length; k++) {
      const a = Math.max(0, k - 5), b = Math.min(marks.length - 1, k + 5)
      fresh.fill((marks[b] - marks[a]) / (b - a), k ? marks[k] : 0, marks[k + 1] ?? n)
    }
    step = fresh
  }
  // Afina cada batida entre quadros, pelo topo da parábola.
  return marks.map((i) => {
    const [a, b, c] = [smooth[i - 1] ?? 0, smooth[i], smooth[i + 1] ?? 0]
    const den = a - 2 * b + c
    return ((i + (den < 0 && b >= a && b >= c ? (0.5 * (a - c)) / den : 0)) * STEP) / RATE
  })
}

export type NoteGrid = { /** 12 valores por quadro, o quadro `i` centrado em `i * passo` segundos. */ c: Float32Array; frames: number; step: number; /** Desvio da gravação em relação ao Lá 440, em semitons. */ detune: number }

/** Quanto soa de cada uma das 12 notas. Só conta o que se destaca das frequências vizinhas: bateria, que cobre tudo, some. */
export function noteGrid(x: Float32Array): NoteGrid {
  const fft = createFFT(NOTE_WINDOW)
  const hz = RATE / NOTE_WINDOW
  const frames = Math.floor(x.length / NOTE_STEP)
  const start = Math.ceil(70 / hz)
  const end = Math.floor(1600 / hz)
  const peaks: { q: number; midi: number; v: number }[] = []
  const log = new Float64Array(end + 40)
  let sinW = 0
  let cos = 0
  for (let q = 0; q < frames; q++) {
    const mag = fft(x, q * NOTE_STEP - NOTE_WINDOW / 2)
    let top = 1e-3
    for (let i = start; i <= end; i++) top = Math.max(top, mag[i])
    let prefix = 0
    for (let i = 0; i < log.length; i++) log[i] = Math.log1p((mag[i] / top) * 100)
    const R = 12
    for (let i = start - R; i < start + R; i++) prefix += log[Math.max(0, i)]
    for (let i = start; i <= end; i++) {
      prefix += log[i + R] - (i - R - 1 >= start - R ? log[Math.max(0, i - R - 1)] : 0)
      if (log[i] < log[i - 1] || log[i] < log[i + 1]) continue
      const v = log[i] - (prefix / (2 * R + 1)) * 1.3
      if (v <= 0) continue
      const den = log[i - 1] - 2 * log[i] + log[i + 1]
      const f = (i + (den ? (0.5 * (log[i - 1] - log[i + 1])) / den : 0)) * hz
      const midi = 69 + 12 * Math.log2(f / 440)
      peaks.push({ q, midi, v: v * Math.min(1, 500 / f) })
      if (f > 200) { sinW += v * Math.sin(2 * Math.PI * midi); cos += v * Math.cos(2 * Math.PI * midi) }
    }
  }
  const detune = Math.atan2(sinW, cos) / (2 * Math.PI)
  const c = new Float32Array(frames * 12)
  for (const { q, midi, v } of peaks) {
    const m = midi - detune
    const near = Math.round(m)
    c[q * 12 + (((near % 12) + 12) % 12)] += v * Math.exp(-0.5 * ((m - near) / 0.22) ** 2)
  }
  return { c, frames, step: NOTE_STEP / RATE, detune }
}
