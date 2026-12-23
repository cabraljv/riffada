import type { RecordingLink } from '../types/recording'
import { noteMidi, type Chart, type ChartEvent } from './chart'

/** Um acorde da cifra, ou um tempo da melodia, que se procura inteiro na gravação. */
export type Section = { chord: string; beats: number; start?: 'bar' | 'section'; /** Melodia: quanto soa de cada uma das 12 notas, no lugar do acorde. */ profile?: number[] }

/** Uma volta só do que se repete. */
function period(t: Section[]): Section[] {
  for (let p = 1; p <= t.length / 2; p++) if (t.length % p === 0 && t.every((x, i) => x.chord === t[i % p].chord && x.beats === t[i % p].beats && !!x.start === !!t[i % p].start)) return t.slice(0, p)
  return t
}

/** Os trechos de uma música pronta. A ordem é a que `Ligacao.trechos` usa: mudar aqui pede ligar as gravações de novo. */
export function sectionsOf(c: Chart): Section[] {
  if (c.kind === 'riff') {
    const profiles = Array.from({ length: c.beats }, () => Array<number>(12).fill(0))
    for (const e of c.events) for (const n of e.notes) {
      for (let b = Math.floor(e.beat); b < Math.min(c.beats, e.beat + e.dur); b++) profiles[b][noteMidi(n) % 12] += Math.min(b + 1, e.beat + e.dur) - Math.max(b, e.beat)
    }
    return profiles.map((profile, b): Section => ({ chord: profile.map((v) => v.toFixed(2)).join(), beats: 1, profile, ...(b % c.meter ? {} : { start: 'bar' as const }) }))
  }
  const sections: Section[] = []
  for (let k = 0; k * c.meter < c.beats; k++) {
    // Dois acordes dividem o compasso ao meio, mesmo que a palhetada da batida caia um pouco depois.
    const names = c.events.filter((e) => Math.floor(e.beat / c.meter) === k && e.chord).map((e) => e.chord!).filter((n, i, l) => n !== l[i - 1])
    names.forEach((chord, i) => sections.push({ chord, beats: c.meter / names.length, ...(i ? {} : { start: 'bar' as const }) }))
  }
  return period(sections)
}

/** Segundo de uma meia batida: as pares são batidas, as ímpares ficam no meio de duas. */
const secondOf = (beats: number[], half: number) => (half % 2 ? (beats[(half - 1) / 2] + beats[(half + 1) / 2]) / 2 : beats[half / 2])

/** Um pedaço da pista: onde começa no compasso, quantos tempos dura e o que se toca nele. */
type Piece = { phase: number; beats: number; events: ChartEvent[] }

/**
 * A música do tamanho da gravação: cada trecho da cifra no lugar em que ele soa, e compassos vazios onde a cifra não
 * chega. `marcas` diz em que segundo da gravação cai cada tempo.
 */
function assemble(base: Chart, l: RecordingLink, piece: (section: number) => Piece): Chart {
  const { meter } = base
  const sec = l.sections.map(([section, a, b]) => ({ a, b, ...piece(section) }))
  // Um salto que cai no meio do compasso deixaria as barras tortas: o compasso cortado vira vazio.
  const kept = sec.filter((c, i) => {
    for (let k = i, end = c.phase + c.beats; k < sec.length; k++) {
      if (end % meter === 0) return true
      const n = sec[k + 1]
      if (!n || n.a > sec[k].b) return true
      if (n.phase !== end % meter) return false
      end += n.beats
    }
    return true
  })
  /** Tempos da pista em cada meia batida ouvida: um 6/8 pode ter sido contado em dois. */
  const perHalf = kept.reduce((s, c) => s + c.beats, 0) / kept.reduce((s, c) => s + c.b - c.a, 0)
  const last = (l.beats.length - 1) * 2
  const media = kept.reduce((s, c) => s + secondOf(l.beats, c.b) - secondOf(l.beats, c.a), 0) / kept.reduce((s, c) => s + c.beats, 0)
  /** Segundo de qualquer ponto da gravação, em meias batidas. Fora do que foi ouvido, segue o andamento médio. */
  const secAt = (h: number) => {
    if (h <= 0) return l.beats[0] + h * perHalf * media
    if (h >= last) return l.beats[l.beats.length - 1] + (h - last) * perHalf * media
    const i = Math.floor(h)
    const [x, y] = [secondOf(l.beats, i), secondOf(l.beats, i + 1)]
    return x + (h - i) * (y - x)
  }
  /** Tempos vazios entre dois trechos: o bastante para o próximo entrar no ponto certo do compasso. */
  const emptyBeats = (c: (typeof kept)[number], n: (typeof kept)[number]) => {
    const rest = (((n.phase - c.phase - c.beats) % meter) + meter) % meter
    return rest + Math.max(rest ? 0 : 1, Math.round(((n.a - c.b) * perHalf - rest) / meter)) * meter
  }
  // Um vão de uma batida só, esticado para um compasso, faria a pista disparar. O compasso antes dele entra no vão.
  for (let i = 1; i < kept.length; i++) {
    const gap = (kept[i].a - kept[i - 1].b) * perHalf
    if (!gap || emptyBeats(kept[i - 1], kept[i]) <= gap * 1.5) continue
    let k = i - 1
    while (k > 0 && kept[k].phase && kept[k - 1].b === kept[k].a) k--
    if (!k) continue
    kept.splice(k, i - k)
    i = k - 1 || 0
  }
  const beatTimes: number[] = []
  const events: ChartEvent[] = []
  const beatNow = () => beatTimes.length - 1
  /** Anda `n` tempos, passando pelas batidas que há entre dois pontos. */
  const advance = (n: number, a: number, b: number) => { for (let k = 1; k <= n; k++) beatTimes.push(secAt(a + ((b - a) * k) / n)) }

  // A introdução em compassos inteiros, na velocidade dela. O que sobra antes deles toca durante a contagem.
  const first = kept[0]
  let intro = first.phase
  while (secAt(first.a - (intro + meter) / perHalf) >= 0) intro += meter
  beatTimes.push(secAt(first.a - intro / perHalf))
  advance(intro, first.a - intro / perHalf, first.a)
  let where = first.a
  kept.forEach((c, i) => {
    if (c.a > where) advance(emptyBeats(kept[i - 1], c), where, c.a)
    const t = beatNow()
    events.push(...c.events.map((e) => ({ ...e, beat: t + e.beat })))
    advance(c.beats, c.a, c.b)
    where = c.b
  })
  // Até o fim do arquivo, fechando o compasso.
  while (beatNow() % meter || l.seconds - beatTimes[beatNow()] > 0.3) {
    advance(1, where, where + 1 / perHalf)
    where += 1 / perHalf
  }
  return { ...base, events, beats: beatNow(), bpm: Math.round(60 / media), beatTimes }
}

/**
 * Música pronta: repete as palhetadas da sequência em cada volta que a gravação dá. A ligação foi feita com os
 * acordes de `original`; `chart` pode ser outra versão dela, com o mesmo ritmo.
 */
export function onRecording(chart: Chart, l: RecordingLink, original = chart): Chart {
  const written = sectionsOf(original).map((t) => t.beats)
  // Na gravação os acordes podem durar metade do que a cifra diz. Tocar a batida inteira em cada um seria tocar no
  // dobro da velocidade da música: vale meia batida por acorde, no andamento dela.
  const [sec, beats] = l.sections.reduce(([s, t], [k, a, b]) => [s + secondOf(l.beats, b) - secondOf(l.beats, a), t + written[k]], [0, 0])
  const halved = chart.kind === 'chords' && (60 * beats) / sec > original.bpm * 1.6 && written.every((d) => d % 2 === 0)
  const lengths = written.map((d) => (halved ? d / 2 : d))
  const start: number[] = []
  lengths.reduce((s, d) => (start.push(s), s + d), 0)
  return assemble(chart, l, (section) => {
    const beats = lengths[section]
    const a = halved ? start[section] * 2 : start[section]
    return { phase: start[section] % chart.meter, beats, events: chart.events.filter((e) => e.beat >= a - 1e-6 && e.beat < a + beats - 1e-6).map((e) => ({ ...e, beat: e.beat - a })) }
  })
}
