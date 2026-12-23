/** Do áudio para números: ataques, batidas e quais notas soam em cada instante. Nada aqui é sorteado. */

export const TAXA = 22050
/** Quadro dos ataques: 11,6 ms. */
export const PASSO = 256
const JANELA = 1024
/** Quadro das notas: janela longa para separar semitons no grave. */
const PASSO_NOTAS = 1024
const JANELA_NOTAS = 8192

/** FFT com tabelas prontas. Devolve sempre o mesmo vetor, que a próxima chamada reescreve. */
function criaFFT(n: number) {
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
export function ataques(x: Float32Array): Float32Array {
  const fft = criaFFT(JANELA)
  const n = Math.floor(x.length / PASSO)
  // Faixas mais largas no agudo, como o ouvido.
  const cortes = [1]
  while (cortes[cortes.length - 1] < JANELA / 2) cortes.push(Math.max(cortes[cortes.length - 1] + 1, Math.round(cortes[cortes.length - 1] * 1.18)))
  cortes[cortes.length - 1] = JANELA / 2
  const faixas = cortes.length - 1
  let antes = new Float64Array(faixas)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const mag = fft(x, i * PASSO - JANELA / 2)
    const agora = new Float64Array(faixas)
    for (let f = 0; f < faixas; f++) {
      let s = 0
      for (let b = cortes[f]; b < cortes[f + 1]; b++) s += mag[b]
      agora[f] = Math.log1p(s)
      if (i) out[i] += Math.max(0, agora[f] - antes[f])
    }
    antes = agora
  }
  // Tira a média em volta (±0,5 s) e deixa a escala igual em qualquer volume.
  const r = Math.round((0.5 * TAXA) / PASSO)
  const soma = new Float64Array(n + 1)
  out.forEach((v, i) => (soma[i + 1] = soma[i] + v))
  const limpo = out.map((v, i) => { const a = Math.max(0, i - r), b = Math.min(n, i + r + 1); return Math.max(0, v - (soma[b] - soma[a]) / (b - a)) })
  const dp = Math.sqrt(limpo.reduce((s, v) => s + v * v, 0) / (n || 1)) || 1
  return limpo.map((v) => v / dp)
}

/** Andamentos prováveis, do mais forte ao mais fraco. Com `dica`, só perto dela, do dobro e da metade. */
export function andamentos(o: Float32Array, dica?: number, quantos = 3): number[] {
  const q = (60 * TAXA) / PASSO
  const forca = new Map<number, number>()
  const ac = (lag: number) => { let s = 0; for (let i = lag; i < o.length; i++) s += o[i] * o[i - lag]; return s / (o.length - lag) }
  const cache = new Map<number, number>()
  const em = (lag: number) => { const a = Math.floor(lag); const v = (l: number) => cache.get(l) ?? (cache.set(l, ac(l)), cache.get(l)!); return v(a) + (v(a + 1) - v(a)) * (lag - a) }
  const max = Math.min(o.length / 5, q / 40 * 4)
  for (let bpm = 50; bpm <= 240; bpm += 0.5) {
    const lag = q / bpm
    let s = 0
    // Os múltiplos afinam a medida: um erro pequeno no andamento cresce em 4 batidas.
    for (const m of [1, 2, 4]) if (lag * m < max) s += em(lag * m) / 3
    const alvo = dica ? Math.min(...[1, 2, 0.5].map((k) => Math.abs(Math.log2(bpm / (dica * k))) + (k === 1 ? 0 : 0.05))) : Math.abs(Math.log2(bpm / 115)) / 6
    forca.set(bpm, s * Math.exp(-0.5 * (alvo / (dica ? 0.09 : 0.25)) ** 2))
  }
  const lista = [...forca].sort((a, b) => b[1] - a[1])
  const out: number[] = []
  for (const [bpm] of lista) {
    if (out.every((b) => Math.abs(Math.log2(b / bpm)) > 0.08)) out.push(bpm)
    if (out.length === quantos) break
  }
  return out
}

/** A sequência de batidas mais regular que passa pelos ataques mais fortes (programação dinâmica de Ellis). Em segundos. */
export function batidas(o: Float32Array, bpm: number, rigidez = 60, firmeza = 6): number[] {
  const n = o.length
  // Passo local: começa constante e se ajusta ao que a primeira passada achou.
  let passo = new Float64Array(n).fill((60 * TAXA) / PASSO / bpm)
  let marcas: number[] = []
  const suave = o.map((_v, i) => { let s = 0; for (let d = -3; d <= 3; d++) s += (o[i + d] ?? 0) * Math.exp(-0.5 * (d / 1.5) ** 2); return s })
  for (let volta = 0; volta < 2; volta++) {
    // Na segunda passada o andamento local já é conhecido: um ataque solto da voz não pode puxar a batida.
    const custo = volta ? rigidez * firmeza : rigidez
    const total = new Float64Array(n)
    const de = new Int32Array(n).fill(-1)
    for (let i = 0; i < n; i++) {
      const p = passo[i]
      let melhor = 0
      for (let j = Math.max(0, Math.round(i - p * 1.6)); j <= i - p * 0.6; j++) {
        const v = total[j] - custo * Math.log((i - j) / p) ** 2
        if (v > melhor || de[i] < 0) { melhor = v; de[i] = j }
      }
      total[i] = suave[i] + melhor
    }
    const p = Math.round(passo[n - 1])
    let fim = n - 1
    for (let i = Math.max(0, n - p); i < n; i++) if (total[i] > total[fim]) fim = i
    marcas = []
    for (let i = fim; i >= 0; i = de[i]) marcas.unshift(i)
    if (volta || marcas.length < 12) break
    const novo = new Float64Array(n)
    for (let k = 0; k < marcas.length; k++) {
      const a = Math.max(0, k - 5), b = Math.min(marcas.length - 1, k + 5)
      novo.fill((marcas[b] - marcas[a]) / (b - a), k ? marcas[k] : 0, marcas[k + 1] ?? n)
    }
    passo = novo
  }
  // Afina cada batida entre quadros, pelo topo da parábola.
  return marcas.map((i) => {
    const [a, b, c] = [suave[i - 1] ?? 0, suave[i], suave[i + 1] ?? 0]
    const den = a - 2 * b + c
    return ((i + (den < 0 && b >= a && b >= c ? (0.5 * (a - c)) / den : 0)) * PASSO) / TAXA
  })
}

export type Notas = { /** 12 valores por quadro, o quadro `i` centrado em `i * passo` segundos. */ c: Float32Array; quadros: number; passo: number; /** Desvio da gravação em relação ao Lá 440, em semitons. */ desafino: number }

/** Quanto soa de cada uma das 12 notas. Só conta o que se destaca das frequências vizinhas: bateria, que cobre tudo, some. */
export function notas(x: Float32Array): Notas {
  const fft = criaFFT(JANELA_NOTAS)
  const hz = TAXA / JANELA_NOTAS
  const quadros = Math.floor(x.length / PASSO_NOTAS)
  const ini = Math.ceil(70 / hz)
  const fim = Math.floor(1600 / hz)
  const picos: { q: number; midi: number; v: number }[] = []
  const log = new Float64Array(fim + 40)
  let sen = 0
  let cos = 0
  for (let q = 0; q < quadros; q++) {
    const mag = fft(x, q * PASSO_NOTAS - JANELA_NOTAS / 2)
    let topo = 1e-3
    for (let i = ini; i <= fim; i++) topo = Math.max(topo, mag[i])
    let soma = 0
    for (let i = 0; i < log.length; i++) log[i] = Math.log1p((mag[i] / topo) * 100)
    const R = 12
    for (let i = ini - R; i < ini + R; i++) soma += log[Math.max(0, i)]
    for (let i = ini; i <= fim; i++) {
      soma += log[i + R] - (i - R - 1 >= ini - R ? log[Math.max(0, i - R - 1)] : 0)
      if (log[i] < log[i - 1] || log[i] < log[i + 1]) continue
      const v = log[i] - (soma / (2 * R + 1)) * 1.3
      if (v <= 0) continue
      const den = log[i - 1] - 2 * log[i] + log[i + 1]
      const f = (i + (den ? (0.5 * (log[i - 1] - log[i + 1])) / den : 0)) * hz
      const midi = 69 + 12 * Math.log2(f / 440)
      picos.push({ q, midi, v: v * Math.min(1, 500 / f) })
      if (f > 200) { sen += v * Math.sin(2 * Math.PI * midi); cos += v * Math.cos(2 * Math.PI * midi) }
    }
  }
  const desafino = Math.atan2(sen, cos) / (2 * Math.PI)
  const c = new Float32Array(quadros * 12)
  for (const { q, midi, v } of picos) {
    const m = midi - desafino
    const perto = Math.round(m)
    c[q * 12 + (((perto % 12) + 12) % 12)] += v * Math.exp(-0.5 * ((m - perto) / 0.22) ** 2)
  }
  return { c, quadros, passo: PASSO_NOTAS / TAXA, desafino }
}
