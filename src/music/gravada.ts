import type { Ligacao } from '../tipos/gravacao'
import { noteMidi, type Chart, type ChartEvent } from './chart'

/** Um acorde da cifra, ou um tempo da melodia, que se procura inteiro na gravação. */
export type Trecho = { acorde: string; tempos: number; inicio?: 'compasso' | 'secao'; /** Melodia: quanto soa de cada uma das 12 notas, no lugar do acorde. */ perfil?: number[] }

/** Uma volta só do que se repete. */
function periodo(t: Trecho[]): Trecho[] {
  for (let p = 1; p <= t.length / 2; p++) if (t.length % p === 0 && t.every((x, i) => x.acorde === t[i % p].acorde && x.tempos === t[i % p].tempos && !!x.inicio === !!t[i % p].inicio)) return t.slice(0, p)
  return t
}

/** Os trechos de uma música pronta. A ordem é a que `Ligacao.trechos` usa: mudar aqui pede ligar as gravações de novo. */
export function trechosDe(c: Chart): Trecho[] {
  if (c.kind === 'riff') {
    const perfis = Array.from({ length: c.beats }, () => Array<number>(12).fill(0))
    for (const e of c.events) for (const n of e.notes) {
      for (let b = Math.floor(e.beat); b < Math.min(c.beats, e.beat + e.dur); b++) perfis[b][noteMidi(n) % 12] += Math.min(b + 1, e.beat + e.dur) - Math.max(b, e.beat)
    }
    return perfis.map((perfil, b): Trecho => ({ acorde: perfil.map((v) => v.toFixed(2)).join(), tempos: 1, perfil, ...(b % c.meter ? {} : { inicio: 'compasso' as const }) }))
  }
  const trechos: Trecho[] = []
  for (let k = 0; k * c.meter < c.beats; k++) {
    // Dois acordes dividem o compasso ao meio, mesmo que a palhetada da batida caia um pouco depois.
    const nomes = c.events.filter((e) => Math.floor(e.beat / c.meter) === k && e.chord).map((e) => e.chord!).filter((n, i, l) => n !== l[i - 1])
    nomes.forEach((acorde, i) => trechos.push({ acorde, tempos: c.meter / nomes.length, ...(i ? {} : { inicio: 'compasso' as const }) }))
  }
  return periodo(trechos)
}

/** Segundo de uma meia batida: as pares são batidas, as ímpares ficam no meio de duas. */
const segundoDe = (batidas: number[], meia: number) => (meia % 2 ? (batidas[(meia - 1) / 2] + batidas[(meia + 1) / 2]) / 2 : batidas[meia / 2])

/** Um pedaço da pista: onde começa no compasso, quantos tempos dura e o que se toca nele. */
type Peca = { fase: number; tempos: number; eventos: ChartEvent[] }

/**
 * A música do tamanho da gravação: cada trecho da cifra no lugar em que ele soa, e compassos vazios onde a cifra não
 * chega. `marcas` diz em que segundo da gravação cai cada tempo.
 */
function monta(base: Chart, l: Ligacao, peca: (trecho: number) => Peca): Chart {
  const { meter } = base
  const seg = l.trechos.map(([trecho, a, b]) => {
    const grade = Array.from({ length: b - a + 1 }, (_, i) => segundoDe(l.batidas, a + i))
    return { trecho, de: grade[0], ate: grade[grade.length - 1], grade, ...peca(trecho) }
  })
  // Um salto que cai no meio do compasso deixaria as barras tortas: o compasso cortado vira vazio.
  const fica = seg.filter((c, i) => {
    for (let k = i, fim = c.fase + c.tempos; k < seg.length; k++) {
      if (fim % meter === 0) return true
      const n = seg[k + 1]
      if (!n || n.de - seg[k].ate > 0.02) return true
      if (n.fase !== fim % meter) return false
      fim += n.tempos
    }
    return true
  })
  const marcas = [0]
  const events: ChartEvent[] = []
  let tempo = 0
  /** Anda `n` tempos passando pelos segundos de `por`, que são igualmente espaçados na música. */
  const anda = (n: number, por: number[]) => {
    for (let k = 1; k <= n; k++) {
      const x = (k / n) * (por.length - 1)
      const i = Math.min(por.length - 2, Math.floor(x))
      marcas.push(por[i] + (x - i) * (por[i + 1] - por[i]))
    }
    tempo += n
  }
  const batida = () => {
    const c = fica[0]
    return c ? fica.reduce((s, x) => s + x.ate - x.de, 0) / fica.reduce((s, x) => s + x.tempos, 0) : 60 / base.bpm
  }
  const media = batida()
  /** Compassos vazios até o próximo trecho, já terminando no ponto do compasso em que ele entra. */
  const vazio = (ate: number, fase: number) => {
    const falta = ate - marcas[tempo]
    const resto = (((fase - tempo) % meter) + meter) % meter
    if (falta < 0.02 && !resto) return
    // A gravação já começa no meio de um compasso: o que falta dele fica antes do segundo zero.
    if (!tempo && falta < resto * media * 0.5) marcas[0] = ate - resto * media
    const n = resto + Math.max(resto ? 0 : 1, Math.round((falta / media - resto) / meter)) * meter
    anda(n || meter, [marcas[tempo], ate])
  }
  for (const c of fica) {
    vazio(c.de, c.fase)
    events.push(...c.eventos.map((e) => ({ ...e, beat: tempo + e.beat })))
    anda(c.tempos, c.grade)
  }
  if (l.segundos - marcas[tempo] > 0.3) vazio(l.segundos, 0)
  // A última volta pode acabar no meio de um compasso.
  while (tempo % meter) anda(1, [marcas[tempo], marcas[tempo] + media])
  return { ...base, events, beats: tempo, bpm: Math.round(60 / media), marcas }
}

/**
 * Música pronta: repete as palhetadas da sequência em cada volta que a gravação dá. A ligação foi feita com os
 * acordes de `original`; `chart` pode ser outra versão dela, com o mesmo ritmo.
 */
export function naGravacao(chart: Chart, l: Ligacao, original = chart): Chart {
  const escritas = trechosDe(original).map((t) => t.tempos)
  // Na gravação os acordes podem durar metade do que a cifra diz. Tocar a batida inteira em cada um seria tocar no
  // dobro da velocidade da música: vale meia batida por acorde, no andamento dela.
  const [seg, tempos] = l.trechos.reduce(([s, t], [k, a, b]) => [s + segundoDe(l.batidas, b) - segundoDe(l.batidas, a), t + escritas[k]], [0, 0])
  const metade = chart.kind === 'acordes' && (60 * tempos) / seg > original.bpm * 1.6 && escritas.every((d) => d % 2 === 0)
  const duracoes = escritas.map((d) => (metade ? d / 2 : d))
  const inicio: number[] = []
  duracoes.reduce((s, d) => (inicio.push(s), s + d), 0)
  return monta(chart, l, (trecho) => {
    const tempos = duracoes[trecho]
    const a = metade ? inicio[trecho] * 2 : inicio[trecho]
    return { fase: inicio[trecho] % chart.meter, tempos, eventos: chart.events.filter((e) => e.beat >= a - 1e-6 && e.beat < a + tempos - 1e-6).map((e) => ({ ...e, beat: e.beat - a })) }
  })
}
