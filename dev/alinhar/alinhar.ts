import { chordTones, INTERVALS, parseChordName } from '../../src/music/theory'
import type { Trecho } from '../../src/music/gravada'
import { andamentos, ataques, batidas, notas, TAXA, type Notas } from './sinal'

export type Cifra = {
  trechos: Trecho[]
  /** `exata`: as durações são de verdade (músicas prontas). `aproximada`: só a ordem é certa (cifra importada). */
  duracao: 'exata' | 'aproximada'
  /** Depois do último acorde volta ao primeiro quantas vezes for preciso. */
  repete: boolean
  bpm?: number
}
export type Casado = { trecho: number; acorde: string; de: number; ate: number; /** Meias batidas da gravação que ocupou. */ meias: number; /** 0 a 1. */ confianca: number }
export type Mapa = {
  bpm: number
  /** Semitons que a gravação soa acima da cifra. */
  tom: number
  desafino: number
  batidas: number[]
  casados: Casado[]
  /** Evidência total a favor da cifra, para comparar hipóteses. */
  pontos: number
}

/** Peso da harmonia: pontos por segundo com o acorde certo. */
const FORCA = 14
/** Quanto outro acorde pode explicar melhor o som antes de a cifra perder o lugar. */
const FOLGA = 0.12
/** Quanto a nota da melodia precisa se destacar. */
const MELODIA = 0.2
const SAI = 5
const ENTRA = { secao: 4, compasso: 5, meio: 12 }
const SALTA = { secao: 7, compasso: 12, meio: 22 }

type Modelo = { nome: string; v: Float64Array }
const norma = (v: Float64Array) => { const m = v.reduce((a, b) => a + b, 0) / 12; const w = v.map((x) => x - m); const n = Math.hypot(...w) || 1; return w.map((x) => x / n) }
/** Como o acorde aparece no som: suas notas e um pouco dos harmônicos de cada uma. */
function modelo(tons: number[], baixo: number | null): Float64Array {
  const v = new Float64Array(12)
  tons.forEach((t, i) => { const p = i === 0 ? 1.15 : 1; v[t] += p; v[(t + 7) % 12] += 0.2 * p; v[(t + 4) % 12] += 0.08 * p })
  if (baixo !== null) v[baixo] += 0.5
  return norma(v)
}
const TRIADES: Modelo[] = Array.from({ length: 12 }, (_, r) => (['maj', 'm'] as const).map((q) => ({ nome: `${r}${q}`, v: modelo(INTERVALS[q].map((i) => (i + r) % 12), null) }))).flat()

/** Média das notas em cada meia batida, centrada e normalizada. */
function porMeia(n: Notas, grade: number[]): Float64Array[] {
  return grade.slice(0, -1).map((a, k) => {
    const b = grade[k + 1]
    const v = new Float64Array(12)
    const i0 = Math.max(0, Math.round(a / n.passo)), i1 = Math.min(n.quadros - 1, Math.max(i0, Math.round(b / n.passo)))
    for (let i = i0; i <= i1; i++) for (let p = 0; p < 12; p++) v[p] += n.c[i * 12 + p]
    return v.some((x) => x > 0) ? norma(v) : v
  })
}
const semelhanca = (a: Float64Array, b: Float64Array, gira = 0) => { let s = 0; for (let p = 0; p < 12; p++) s += a[(p + gira) % 12] * b[p]; return s }

type Duracao = { d: number; custo: number }
function duracoes(tempos: number, tipo: Cifra['duracao']): Duracao[] {
  const nom = Math.max(1, Math.round(tempos * 2))
  if (tipo === 'exata') return [{ d: nom, custo: 0 }, ...[-1, 1].map((x) => ({ d: nom + x, custo: 7 })), ...[-2, 2].map((x) => ({ d: nom + x, custo: 9 }))].filter((x) => x.d > 0)
  // Em meias batidas. Durações redondas saem mais baratas.
  const ternario = nom % 3 === 0
  return (ternario ? [[1, 5], [2, 3], [3, 1.2], [6, 0.3], [9, 3], [12, 0], [18, 1.6], [24, 0.3], [36, 1.5]] : [[1, 5], [2, 1.2], [3, 4], [4, 0.3], [6, 2], [8, 0], [12, 1.6], [16, 0.3], [24, 2], [32, 1.5]]).map(([d, c]) => ({ d, custo: c + 1.3 * Math.abs(Math.log2(d / nom)) }))
}

type Caminho = { pontos: number; passos: { i: number; de: number; ate: number }[] }
/**
 * Viterbi sobre meias batidas. Cada acorde ocupa um bloco inteiro; entre blocos a música segue a cifra, salta para
 * outro ponto dela ou fica fora (introdução, solo, final). Ficar fora vale zero, então a cifra só entra onde explica o som.
 * Fora da cifra ele lembra onde parou: depois do solo, o provável é continuar dali.
 */
function viterbi(c: Cifra, acumulado: Float64Array[], qual: number[], ritmo: Float64Array, M: number, nominal: number): Caminho {
  const N = c.trechos.length
  const nivel = c.trechos.map((t, i) => (i === 0 ? 'secao' : (t.inicio ?? 'meio')))
  const durs = c.trechos.map((t) => duracoes(t.tempos * nominal, c.duracao))
  const abre = new Float64Array((M + 1) * N)
  /** De onde o acorde veio: `j` é o acorde j, `N + j` é "fora, tendo parado no acorde j - 1". */
  const deOnde = new Int32Array((M + 1) * N)
  const fecha = new Float64Array((M + 1) * N).fill(-Infinity)
  const comeco = new Int32Array((M + 1) * N)
  const fora = new Float64Array(N + 1).fill(-Infinity)
  fora[0] = 0
  /** Desde quando está fora, tendo parado em `j - 1`. */
  const foraDesde = new Int32Array((M + 1) * (N + 1))
  for (let t = 0; t <= M; t++) {
    let salto = -Infinity
    let quem = 0
    if (t) for (let i = 0; i < N; i++) {
      let melhor = -Infinity
      const ac = acumulado[qual[i]]
      for (const { d, custo } of durs[i]) {
        if (d > t) continue
        const v = abre[(t - d) * N + i] + ac[t] - ac[t - d] - custo
        if (v > melhor) { melhor = v; comeco[t * N + i] = t - d }
      }
      fecha[t * N + i] = melhor
      if (melhor > salto) { salto = melhor; quem = i }
    }
    let foraMax = -Infinity
    let foraQuem = 0
    for (let j = 0; j <= N; j++) {
      const k = t * (N + 1) + j
      foraDesde[k] = t ? foraDesde[k - N - 1] : 0
      if (j && t && fecha[t * N + j - 1] - SAI > fora[j]) { fora[j] = fecha[t * N + j - 1] - SAI; foraDesde[k] = t }
      if (fora[j] > foraMax) { foraMax = fora[j]; foraQuem = j }
    }
    for (let i = 0; i < N; i++) {
      let v = -Infinity
      let de = N
      const tenta = (x: number, d: number) => { if (x > v) { v = x; de = d } }
      // Volta de onde parou, ou de outro ponto. Numa sequência que se repete, tanto faz.
      tenta(fora[i] - ENTRA[c.repete ? nivel[i] : 'secao'], N + i)
      tenta(foraMax - ENTRA[nivel[i]] - (c.repete ? 0 : SALTA[nivel[i]]), N + foraQuem)
      const ant = i ? i - 1 : c.repete ? N - 1 : -1
      if (t) {
        if (ant >= 0) tenta(fecha[t * N + ant], ant)
        tenta(salto - SALTA[nivel[i]], quem)
      }
      abre[t * N + i] = v + ritmo[t]
      deOnde[t * N + i] = de
    }
  }
  // O áudio pode acabar dentro da cifra: aí não cobra saída.
  let pontos = -Infinity
  let em = N
  for (let j = 0; j <= N; j++) if (fora[j] > pontos) { pontos = fora[j]; em = N + j }
  for (let k = 0; k < N; k++) if (fecha[M * N + k] > pontos) { pontos = fecha[M * N + k]; em = k }
  const passos: Caminho['passos'] = []
  for (let t = M; ;) {
    if (em >= N) {
      const j = em - N
      if (!j) break
      t = foraDesde[t * (N + 1) + j]
      em = j - 1
    }
    const de = comeco[t * N + em]
    passos.push({ i: em, de, ate: t })
    em = deOnde[de * N + em]
    t = de
  }
  return { pontos, passos: passos.reverse() }
}

export type Som = { ataques: Float32Array; notas: Notas; segundos: number }
/** A parte cara, que não depende da cifra. `x` é mono a 22050 Hz. */
export const analisa = (x: Float32Array): Som => ({ ataques: ataques(x), notas: notas(x), segundos: x.length / TAXA })

export function alinha(som: Som, c: Cifra, { tom }: { tom?: number } = {}): Mapa {
  const nomes = [...new Set(c.trechos.map((t) => t.acorde))]
  const melodia = c.trechos.some((t) => t.perfil)
  const mods = nomes.map((n) => {
    const perfil = c.trechos.find((t) => t.acorde === n)!.perfil
    if (perfil) return norma(Float64Array.from(perfil))
    const a = parseChordName(n)
    if (!a) throw new Error(`Não conheço o acorde "${n}"`)
    return modelo(chordTones(a), a.bass)
  })
  const qual = c.trechos.map((t) => nomes.indexOf(t.acorde))
  // Quantas batidas ouvidas valem um tempo da cifra: um 6/8 pode ser contado em três ou em seis.
  const unidades = [1, 0.5, 2, 1 / 3, 2 / 3, 1.5].filter((n) => c.trechos.every((t) => { const d = t.tempos * 2 * n; return d >= 1 && Math.abs(d - Math.round(d)) < 1e-6 }))
  let melhor: Mapa | null = null
  // O bpm da cifra é só uma dica: a gravação pode ser de outra versão, ou contada em outra unidade.
  const candidatos = [...andamentos(som.ataques, c.bpm), ...(c.bpm ? andamentos(som.ataques, undefined, 4) : [])]
  for (const bpm of candidatos.filter((b, i) => candidatos.findIndex((x) => Math.abs(Math.log2(x / b)) < 0.03) === i)) {
    const b = batidas(som.ataques, bpm)
    if (b.length < 4) continue
    const grade = b.flatMap((t, i) => (i + 1 < b.length ? [t, (t + b[i + 1]) / 2] : [t]))
    const M = grade.length - 1
    const meias = porMeia(som.notas, grade)
    // Dica fraca de que acorde troca junto com um ataque: desempata, não decide.
    const ritmo = Float64Array.from(grade, (t) => { const q = Math.round((t * TAXA) / 256); let m = 0; for (let k = -2; k <= 2; k++) m = Math.max(m, som.ataques[q + k] ?? 0); return 0.25 * Math.min(4, m) - 0.5 })
    // Só os tons em que os acordes da cifra, em qualquer ordem, mais se parecem com o som.
    const tons = Array.from({ length: 12 }, (_, g) => {
      const parecido = mods.map((m) => meias.map((v) => semelhanca(v, m, g)))
      return { g, parecido, nota: meias.reduce((s, _v, t) => s + Math.max(...parecido.map((l) => l[t])), 0) }
    }).filter(({ g }) => tom === undefined || g === ((tom % 12) + 12) % 12).sort((x, y) => y.nota - x.nota).slice(0, 4)
    for (const { g, parecido } of tons) {
      const soma = parecido.map((l, k) => {
        const s = new Float64Array(M + 1)
        if (melodia) {
          // A melodia vem com a harmonia por cima, então não ganha de um acorde. Basta soar mais que o resto da escala.
          l.forEach((v, t) => (s[t + 1] = s[t] + FORCA * (grade[t + 1] - grade[t]) * (0.5 * v - MELODIA)))
          return s
        }
        l.forEach((_v, t) => {
          let rival = 0
          for (const x of TRIADES) rival = Math.max(rival, semelhanca(meias[t], x.v, g))
          for (const p of parecido) rival = Math.max(rival, p[t])
          s[t + 1] = s[t] + FORCA * (grade[t + 1] - grade[t]) * (rival > 0 ? Math.max(-0.45, parecido[k][t] - rival + FOLGA + 0.12 * (parecido[k][t] - 0.5)) : -0.05)
        })
        return s
      })
      // Na cifra importada, a duração de cada acorde é palpite: testa também a metade e o dobro.
      const [{ valor, passos }] = (c.duracao === 'exata' ? unidades : [1, 0.5, 2, 1.5, 0.75]).map((n) => {
        const v = viterbi(c, soma, qual, ritmo, M, n)
        // Na dúvida, o andamento mais perto do que a cifra diz, contado na unidade dela.
        return { ...v, valor: v.pontos - (c.bpm ? 6 * Math.abs(Math.log2(bpm / n / c.bpm)) : 0) }
      }).sort((x, y) => y.valor - x.valor)
      if (melhor && valor <= melhor.pontos) continue
      melhor = {
        bpm, tom: g > 6 ? g - 12 : g, desafino: som.notas.desafino, batidas: b, pontos: valor,
        casados: passos.map(({ i, de, ate }) => {
          const media = (l: number[]) => { let s = 0; for (let t = de; t < ate; t++) s += l[t]; return s / (ate - de) }
          const meu = media(parecido[qual[i]])
          let outro = -1
          parecido.forEach((l, k) => { if (k !== qual[i]) outro = Math.max(outro, media(l)) })
          return { trecho: i, acorde: c.trechos[i].acorde, de: grade[de], ate: grade[ate], meias: ate - de, confianca: Math.min(1, Math.max(0, 0.5 + (meu - Math.max(outro, 0.3)) * 2)) * Math.min(1, Math.max(0, meu / 0.6)) }
        }),
      }
    }
  }
  if (!melhor) throw new Error('Não achei batidas neste áudio')
  return melhor
}
