/**
 * Muda a duração sem mudar a altura (WSOLA): recorta janelas do som e cola mais perto ou mais longe, escolhendo para
 * cada uma o recorte que melhor continua o anterior. `fator` 1,25 deixa 25% mais longo.
 */
export function stretch(channels: Float32Array[], factor: number, rate: number): Float32Array<ArrayBuffer>[] {
  const n = channels[0].length
  const J = 2 * Math.round(rate * 0.023)
  const half = J / 2
  const slack = Math.round(rate * 0.009)
  const total = Math.ceil(n * factor)
  const output = channels.map(() => new Float32Array(total + J))
  const mono = new Float32Array(n + J + slack * 2)
  for (const c of channels) for (let i = 0; i < n; i++) mono[i] += c[i] / channels.length
  const window = Float32Array.from({ length: J }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / J))
  let before = 0
  for (let k = 0; k * half < total; k++) {
    // O centro da janela é que tem que cair no instante certo.
    const target = Math.round((k * half + half) / factor) - half
    let pos = target
    if (k) {
      // O recorte que mais se parece com a continuação natural do anterior. Primeiro de 8 em 8, depois fino.
      const ideal = before + half
      const similarity = (p: number, step: number) => { let s = 0, e = 1e-9; for (let i = 0; i < half; i += step) { const v = mono[p + i] ?? 0; s += v * (mono[ideal + i] ?? 0); e += v * v } return s / Math.sqrt(e) }
      let top = -Infinity
      for (let d = -slack; d <= slack; d += 8) { const p = target + d; if (p < 0) continue; const v = similarity(p, 8); if (v > top) { top = v; pos = p } }
      const near = pos
      top = -Infinity
      for (let p = Math.max(0, near - 7); p <= near + 7; p++) { const v = similarity(p, 3); if (v > top) { top = v; pos = p } }
    }
    before = pos
    const o = k * half
    channels.forEach((c, j) => {
      const s = output[j]
      for (let i = 0; i < J && o + i < s.length; i++) s[o + i] += (c[pos + i] ?? 0) * (k || i >= half ? window[i] : 1)
    })
  }
  return output.map((s) => s.slice(0, total))
}
