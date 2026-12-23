/**
 * Muda a duração sem mudar a altura (WSOLA): recorta janelas do som e cola mais perto ou mais longe, escolhendo para
 * cada uma o recorte que melhor continua o anterior. `fator` 1,25 deixa 25% mais longo.
 */
export function estica(canais: Float32Array[], fator: number, taxa: number): Float32Array<ArrayBuffer>[] {
  const n = canais[0].length
  const J = 2 * Math.round(taxa * 0.023)
  const meio = J / 2
  const folga = Math.round(taxa * 0.009)
  const total = Math.ceil(n * fator)
  const saida = canais.map(() => new Float32Array(total + J))
  const mono = new Float32Array(n + J + folga * 2)
  for (const c of canais) for (let i = 0; i < n; i++) mono[i] += c[i] / canais.length
  const janela = Float32Array.from({ length: J }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / J))
  let antes = 0
  for (let k = 0; k * meio < total; k++) {
    // O centro da janela é que tem que cair no instante certo.
    const alvo = Math.round((k * meio + meio) / fator) - meio
    let pos = alvo
    if (k) {
      // O recorte que mais se parece com a continuação natural do anterior. Primeiro de 8 em 8, depois fino.
      const ideal = antes + meio
      const nota = (p: number, passo: number) => { let s = 0, e = 1e-9; for (let i = 0; i < meio; i += passo) { const v = mono[p + i] ?? 0; s += v * (mono[ideal + i] ?? 0); e += v * v } return s / Math.sqrt(e) }
      let topo = -Infinity
      for (let d = -folga; d <= folga; d += 8) { const p = alvo + d; if (p < 0) continue; const v = nota(p, 8); if (v > topo) { topo = v; pos = p } }
      const perto = pos
      topo = -Infinity
      for (let p = Math.max(0, perto - 7); p <= perto + 7; p++) { const v = nota(p, 3); if (v > topo) { topo = v; pos = p } }
    }
    antes = pos
    const o = k * meio
    canais.forEach((c, j) => {
      const s = saida[j]
      for (let i = 0; i < J && o + i < s.length; i++) s[o + i] += (c[pos + i] ?? 0) * (k || i >= meio ? janela[i] : 1)
    })
  }
  return saida.map((s) => s.slice(0, total))
}
