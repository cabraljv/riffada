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
  const seg = l.trechos.map(([trecho, a, b]) => ({ a, b, ...peca(trecho) }))
  // Um salto que cai no meio do compasso deixaria as barras tortas: o compasso cortado vira vazio.
  const fica = seg.filter((c, i) => {
    for (let k = i, fim = c.fase + c.tempos; k < seg.length; k++) {
      if (fim % meter === 0) return true
      const n = seg[k + 1]
      if (!n || n.a > seg[k].b) return true
      if (n.fase !== fim % meter) return false
      fim += n.tempos
    }
    return true
  })
  /** Tempos da pista em cada meia batida ouvida: um 6/8 pode ter sido contado em dois. */
  const porMeia = fica.reduce((s, c) => s + c.tempos, 0) / fica.reduce((s, c) => s + c.b - c.a, 0)
  const ultima = (l.batidas.length - 1) * 2
  const media = fica.reduce((s, c) => s + segundoDe(l.batidas, c.b) - segundoDe(l.batidas, c.a), 0) / fica.reduce((s, c) => s + c.tempos, 0)
  /** Segundo de qualquer ponto da gravação, em meias batidas. Fora do que foi ouvido, segue o andamento médio. */
  const em = (h: number) => {
    if (h <= 0) return l.batidas[0] + h * porMeia * media
    if (h >= ultima) return l.batidas[l.batidas.length - 1] + (h - ultima) * porMeia * media
    const i = Math.floor(h)
    const [x, y] = [segundoDe(l.batidas, i), segundoDe(l.batidas, i + 1)]
    return x + (h - i) * (y - x)
  }
  /** Tempos vazios entre dois trechos: o bastante para o próximo entrar no ponto certo do compasso. */
  const vazios = (c: (typeof fica)[number], n: (typeof fica)[number]) => {
    const resto = (((n.fase - c.fase - c.tempos) % meter) + meter) % meter
    return resto + Math.max(resto ? 0 : 1, Math.round(((n.a - c.b) * porMeia - resto) / meter)) * meter
  }
  // Um vão de uma batida só, esticado para um compasso, faria a pista disparar. O compasso antes dele entra no vão.
  for (let i = 1; i < fica.length; i++) {
    const vao = (fica[i].a - fica[i - 1].b) * porMeia
    if (!vao || vazios(fica[i - 1], fica[i]) <= vao * 1.5) continue
    let k = i - 1
    while (k > 0 && fica[k].fase && fica[k - 1].b === fica[k].a) k--
    if (!k) continue
    fica.splice(k, i - k)
    i = k - 1 || 0
  }
  const marcas: number[] = []
  const events: ChartEvent[] = []
  const tempo = () => marcas.length - 1
  /** Anda `n` tempos, passando pelas batidas que há entre dois pontos. */
  const anda = (n: number, a: number, b: number) => { for (let k = 1; k <= n; k++) marcas.push(em(a + ((b - a) * k) / n)) }

  // A introdução em compassos inteiros, na velocidade dela. O que sobra antes deles toca durante a contagem.
  const um = fica[0]
  let intro = um.fase
  while (em(um.a - (intro + meter) / porMeia) >= 0) intro += meter
  marcas.push(em(um.a - intro / porMeia))
  anda(intro, um.a - intro / porMeia, um.a)
  let onde = um.a
  fica.forEach((c, i) => {
    if (c.a > onde) anda(vazios(fica[i - 1], c), onde, c.a)
    const t = tempo()
    events.push(...c.eventos.map((e) => ({ ...e, beat: t + e.beat })))
    anda(c.tempos, c.a, c.b)
    onde = c.b
  })
  // Até o fim do arquivo, fechando o compasso.
  while (tempo() % meter || l.segundos - marcas[tempo()] > 0.3) {
    anda(1, onde, onde + 1 / porMeia)
    onde += 1 / porMeia
  }
  return { ...base, events, beats: tempo(), bpm: Math.round(60 / media), marcas }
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
