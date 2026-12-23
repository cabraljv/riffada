import { SONGS } from '../../src/data/songs'
import { alinha, analisa, type Cifra, type Mapa } from './alinhar'
import { deChart } from './cifra'
import { banda, type Bloco, type Gabarito } from './sintese'

/** Fração do tempo da cifra em que o mapa aponta o trecho certo, e o erro das trocas. */
export function confere(m: Mapa, g: Gabarito[], fim: number, nome: (i: number) => string) {
  let certo = 0, acorde = 0, total = 0, foraCerto = 0, foraTotal = 0
  for (let t = 0.05; t < fim; t += 0.05) {
    const v = g.find((x) => x.de <= t && t < x.ate)
    const p = m.casados.find((x) => x.de <= t && t < x.ate)
    if (v) { total++; if (p?.trecho === v.trecho) certo++; if (p && p.acorde === nome(v.trecho)) acorde++ } else { foraTotal++; if (!p) foraCerto++ }
  }
  const erros = g.map((v) => Math.min(9, ...m.casados.filter((p) => p.trecho === v.trecho).map((p) => Math.abs(p.de - v.de)))).sort((a, b) => a - b)
  return { certo: certo / total, acorde: acorde / total, fora: foraTotal ? foraCerto / foraTotal : 1, mediana: erros[erros.length >> 1] * 1000, p90: erros[Math.floor(erros.length * 0.9)] * 1000 }
}

const ESTRANHOS = ['Eb', 'Bbm', 'F#', 'Abm', 'Db', 'Fm', 'B', 'Cm']
export function monta(id: string, n: number, tipo: 'exata' | 'aproximada') {
  const s = SONGS.find((x) => x.id === id)!
  const base = deChart(s.chart)
  let r = (n * 48271 + 7) % 2147483647
  const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647
  const outros = (k: number): Bloco[] => Array.from({ length: k }, (_, i) => ({ acorde: ESTRANHOS.filter((e) => !base.trechos.some((t) => t.acorde === e))[(i + n) % 6], tempos: 4, trecho: -1 }))
  const so = (k: number): Bloco[] => [{ acorde: null, tempos: k, trecho: -1 }]
  let cifra: Cifra
  let blocos: Bloco[]
  if (tipo === 'exata') {
    cifra = base
    const volta = base.trechos.map((t, i) => ({ acorde: t.acorde, tempos: t.tempos, trecho: i }))
    const vezes = (k: number) => Array.from({ length: Math.max(1, Math.round((k * 16) / volta.reduce((a, b) => a + b.tempos, 0))) }, () => volta).flat()
    blocos = [...so(8), ...vezes(4), ...outros(8), ...vezes(4), ...so(4)]
  } else {
    // A cifra importada só sabe a ordem: o áudio estica alguns acordes, encurta outros e tem um solo que ela não traz.
    const seq = Array.from({ length: Math.ceil(40 / base.trechos.length) }, () => base.trechos).flat()
    cifra = { trechos: seq.map((t, i) => ({ acorde: t.acorde, tempos: 4, ...(i % 16 === 0 ? { inicio: 'secao' as const } : i % 4 === 0 ? { inicio: 'compasso' as const } : {}) })), duracao: 'aproximada', repete: false, bpm: base.bpm }
    const bl = seq.map((t, i) => ({ acorde: t.acorde, tempos: rnd() < 0.2 ? 8 : rnd() < 0.2 ? 2 : t.tempos, trecho: i }))
    blocos = [...so(8), ...bl.slice(0, 16), ...outros(8), ...bl.slice(16), ...so(4)]
  }
  const semis = [0, -1, 0, 0.15, -1, 0][n % 6]
  const { x, gabarito } = banda(blocos, { bpm: base.bpm! * (0.96 + 0.08 * rnd()), deriva: 0.03, semis, voz: 0.12, bateria: 0.8, semente: n + 1, silencio: rnd() * 2 })
  return { som: analisa(x), cifra, gabarito, semis }
}
export function caso(id: string, n: number, tipo: 'exata' | 'aproximada', pronto = monta(id, n, tipo)) {
  const { som, cifra, gabarito, semis } = pronto
  const m = alinha(som, cifra)
  return { ...confere(m, gabarito, som.segundos, (i) => cifra.trechos[i].acorde), m, gabarito, tomCerto: m.tom === Math.round(semis), bpm: cifra.bpm! }
}
