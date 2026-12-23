import { noteMidi, uniqueChordNames, type ChartEvent } from '../music/chart'
import { noteName } from '../music/theory'
import { CHORD_OK, chordMatch, chroma, chromaOf, detectPitch, gained, newborn, noteDistance, SNAP, snapshot } from './detect'

export type Verdict = 'otimo' | 'bom' | 'erro'
/** Por que uma nota não foi perfeita. */
export type Reason = 'adiantado' | 'atrasado' | 'nota' | 'silencio'
/** `ms` é o desvio do tempo certo: positivo é atraso. */
export type Outcome = { v: Verdict; motivo?: Reason; soou?: string; ms?: number }
export type Tally = { otimo: number; bom: number; erro: number; combo: number; melhor: number }
export const EMPTY_TALLY: Tally = { otimo: 0, bom: 0, erro: 0, combo: 0, melhor: 0 }

export const WINDOW = 0.17
const GREAT = 0.075
/** Até aqui dá para dizer "a nota estava certa, mas fora do tempo". */
const REACH = 0.3

/** A palhetada aconteceu em algum ponto do bloco que a revelou: em média, no meio dele. */
export const ONSET_BACK = 0.012

type Heard = { off: number; at: number; raw: number; wrong: Map<string, number>; right: number; before: Float32Array | null }

const nameOf = (e: ChartEvent) => e.chord ?? noteName(noteMidi(e.notes[0]))

/** Compara o que a pessoa toca com o tempo e a altura de cada evento do chart. */
export class Judge {
  readonly outcomes: (Outcome | undefined)[]
  private heard: (Heard | undefined)[]
  private names: string[]
  /** Últimas notas ouvidas, com o horário sem correção. */
  private log: { raw: number; nome: string }[] = []
  private misses = 0
  /** Já chegou algum som ou toque? Silêncio desde o começo é cabo solto, não erro. */
  awake = false
  tally: Tally = { ...EMPTY_TALLY }
  /**
   * `timeOf` recebe o índice do evento e devolve o horário dele em segundos.
   * `lag` é o atraso inicial do aparelho (fone Bluetooth passa fácil de 100 ms).
   */
  constructor(private events: ChartEvent[], private timeOf: (i: number) => number, private onOutcome: (i: number, o: Outcome) => void, private lag = 0) {
    this.outcomes = Array(events.length)
    this.heard = Array(events.length)
    this.names = uniqueChordNames(events)
  }

  private settle(i: number, o: Outcome) {
    if (this.outcomes[i]) return
    this.outcomes[i] = o
    const t = this.tally
    const combo = o.v === 'erro' ? 0 : t.combo + 1
    this.misses = o.v === 'erro' ? this.misses + 1 : 0
    this.tally = { ...t, [o.v]: t[o.v] + 1, combo, melhor: Math.max(t.melhor, combo) }
    const nome = o.motivo === 'nota' ? o.soou : nameOf(this.events[i])
    const h = this.heard[i]
    if (h && nome) this.log = [...this.log, { raw: h.raw, nome }].slice(-6)
    this.onOutcome(i, o)
    this.recalibrate()
  }

  private timed(off: number): Outcome {
    const late = off > 0 ? 'atrasado' : 'adiantado'
    const ms = Math.round(off * 1000)
    if (Math.abs(off) <= GREAT) return { v: 'otimo', ms }
    return { v: Math.abs(off) <= WINDOW ? 'bom' : 'erro', motivo: late, ms }
  }

  private nearest(at: number, reach: number, free: (i: number) => boolean) {
    let best = -1
    let dist = reach
    for (let i = 0; i < this.events.length; i++) {
      const d = Math.abs(this.timeOf(i) - at)
      if (d <= dist && free(i)) {
        best = i
        dist = d
      }
    }
    return best
  }

  /** Toque na tela ou tecla: só o tempo conta. */
  tap(at: number) {
    this.awake = true
    const now = at - this.lag
    const i = this.nearest(now, WINDOW, (k) => !this.outcomes[k])
    if (i < 0) return
    this.settle(i, this.timed(now - this.timeOf(i)))
    this.learn(now - this.timeOf(i))
  }

  private learn(off: number) {
    this.lag = Math.min(0.6, Math.max(-0.3, this.lag + off * 0.25))
  }

  /**
   * Se quase tudo está errado mas as notas ouvidas batem com a música num outro atraso,
   * quem está fora é o relógio do aparelho, não a pessoa.
   */
  private recalibrate() {
    if (this.misses < 3 || this.log.length < 4) return
    const fits = (lag: number) => this.log.filter((h) => this.events.some((e, i) => nameOf(e) === h.nome && Math.abs(h.raw - lag - this.timeOf(i)) < 0.07)).length
    let best = this.lag
    let top = fits(this.lag)
    for (let lag = -0.3; lag <= 0.6; lag += 0.02) {
      const n = fits(lag)
      if (n > top || (n === top && Math.abs(lag - this.lag) < Math.abs(best - this.lag))) {
        top = n
        best = lag
      }
    }
    if (top < this.log.length * 0.75 || Math.abs(best - this.lag) < 0.05) return
    this.lag = best
    this.log = []
    this.misses = 0
  }

  /** Palhetada ouvida na entrada de áudio. O atraso que sobra é aprendido aos poucos. */
  onset(at: number) {
    this.awake = true
    const now = at - this.lag
    const i = this.nearest(now, REACH, (k) => !this.outcomes[k] && !this.heard[k])
    if (i < 0) return
    const off = now - this.timeOf(i)
    // Uma palhetada muito perto de um evento já respondido é eco ou nota a mais, não a próxima nota.
    if (Math.abs(off) > WINDOW && this.nearest(now, 0.12, (k) => k !== i) >= 0) return
    this.heard[i] = { off, at: now, raw: at, wrong: new Map(), right: 0, before: null }
    if (Math.abs(off) <= WINDOW) this.learn(off)
  }

  /** Som captado agora: confere se a nota ou o acorde esperado está soando. */
  hear(samples: Float32Array, rate: number, at: number) {
    const now = at - this.lag
    for (let i = 0; i < this.events.length; i++) {
      const h = this.heard[i]
      if (this.outcomes[i]) continue
      const e = this.events[i]
      if (!h) {
        // Ligados, slide e tapping quase não têm ataque: basta a nota aparecer na hora.
        if (e.tech && 'hpts'.includes(e.tech) && Math.abs(now - this.timeOf(i)) < WINDOW && now > this.timeOf(i) && matches(e, samples, rate)) this.settle(i, { v: 'otimo' })
        continue
      }
      // Guarda como estava o som logo antes desta palhetada.
      h.before ??= snapshot(samples.subarray(0, samples.length - Math.round(rate * 0.028)))
      const since = now - h.at
      if (e.notes.length === 1) this.single(i, e, h, since, samples, rate)
      else this.many(i, e, h, since, samples, rate)
    }
  }

  private single(i: number, e: ChartEvent, h: Heard, since: number, samples: Float32Array, rate: number) {
    if (since < 0.06) return
    const span = Math.min(samples.length, Math.max(2048, Math.round((since + 0.004) * rate)))
    const target = noteMidi(e.notes[0])
    const before = this.events[i - 1]
    const n = newborn(h.before!, snapshot(samples.subarray(samples.length - span)), rate, target, before !== undefined && before.notes.length === 1 && noteMidi(before.notes[0]) === target)
    if (!n) return
    const bent = e.tech === 'b' && n.midi - target > 0 && n.midi - target <= 2
    if (n.ok || bent) {
      if (++h.right >= 2) this.settle(i, this.timed(h.off))
      return
    }
    this.vote(i, h, noteName(n.midi), since > 0.15 ? 4 : 99)
  }

  private many(i: number, e: ChartEvent, h: Heard, since: number, samples: Float32Array, rate: number) {
    if (since < 0.07) return
    if (e.chord) {
      // Só o som desta palhetada: com a janela inteira, a batida certa de antes perdoava a errada de agora.
      if (since < 0.1) return
      const own = snapshot(samples.subarray(samples.length - Math.min(samples.length, Math.round(since * rate))))
      if (chordMatch(chromaOf(own, rate / SNAP), e.chord) >= CHORD_OK * 0.7) return this.settle(i, this.timed(h.off))
    } else if (matches(e, samples, rate)) return this.settle(i, this.timed(h.off))
    // Corda solta do acorde anterior ainda vibrando suja o som: olha só o que entrou agora.
    if (e.chord && since > 0.1) {
      const span = Math.min(samples.length, Math.round(since * rate))
      const fresh = gained(h.before!, snapshot(samples.subarray(samples.length - span)))
      if (chordMatch(chromaOf(fresh, rate / SNAP), e.chord) >= CHORD_OK) return this.settle(i, this.timed(h.off))
    }
    const other = e.chord ? this.otherChord(e.chord, samples, rate) : null
    if (other) this.vote(i, h, other, since > 0.24 ? 4 : 99)
  }

  private vote(i: number, h: Heard, name: string, need: number) {
    const n = (h.wrong.get(name) ?? 0) + 1
    h.wrong.set(name, n)
    if (n >= need) this.settle(i, { v: 'erro', motivo: 'nota', soou: name, ms: Math.round(h.off * 1000) })
  }

  /** Qual acorde desta música soou no lugar do pedido. */
  private otherChord(want: string, samples: Float32Array, rate: number): string | null {
    const c = chroma(samples, rate)
    let best: string | null = null
    let top = 0.75
    for (const n of this.names) {
      const m = n === want ? 0 : chordMatch(c, n)
      if (m > top) {
        top = m
        best = n
      }
    }
    return best
  }

  /** Eventos que passaram sem resposta viram erro. */
  expire(at: number, grace = WINDOW) {
    const now = at - this.lag
    for (let i = 0; i < this.events.length; i++) {
      if (this.outcomes[i] || now - this.timeOf(i) <= grace) continue
      const h = this.heard[i]
      const guess = h && [...h.wrong].sort((a, b) => b[1] - a[1])[0]
      this.settle(i, h ? { v: 'erro', motivo: 'nota', ...(guess ? { soou: guess[0] } : {}) } : { v: 'erro', motivo: 'silencio' })
    }
  }

  /** Atraso do aparelho aprendido até aqui, em segundos. */
  get delay() {
    return this.lag
  }

  get score() {
    const { otimo, bom, erro } = this.tally
    const n = otimo + bom + erro
    return n ? (otimo + bom * 0.7) / n : 0
  }
}

const tail = (s: Float32Array) => s.subarray(s.length - 4096)

export function matches(e: ChartEvent, samples: Float32Array, rate: number): boolean {
  if (e.chord) return chordMatch(chroma(samples, rate), e.chord) >= CHORD_OK * 0.7
  if (e.notes.length === 1) {
    const p = detectPitch(tail(samples), rate)
    // Bend termina dois semitons acima da casa apertada.
    return !!p && (noteDistance(p.freq, noteMidi(e.notes[0])) < 0.6 || (e.tech === 'b' && noteDistance(p.freq, noteMidi(e.notes[0]) + 2) < 0.9))
  }
  const c = chroma(samples, rate)
  const want = [...new Set(e.notes.map((n) => noteMidi(n) % 12))]
  return want.reduce((s, n) => s + c[n], 0) / Math.sqrt(want.length) > 0.7
}

export type Spot = { from: number; to: number; erros: number }
/** Trecho de dois compassos com mais erros, para treinar separado. */
export function worstSpot(events: ChartEvent[], outcomes: (Outcome | undefined)[], meter: number, bars: number): Spot | null {
  const miss = Array(bars).fill(0)
  outcomes.forEach((o, i) => {
    if (o?.v === 'erro') miss[Math.floor(events[i].beat / meter)]++
  })
  if (bars <= 2) return null
  let best: Spot | null = null
  for (let b = 0; b + 2 <= bars; b++) {
    const erros = miss[b] + miss[b + 1]
    if (erros > (best?.erros ?? 1)) best = { from: b, to: b + 2, erros }
  }
  return best
}

/** Frase curta sobre a nota, para ler de relance enquanto toca. */
export function explain(o: Outcome, e: ChartEvent, tapping = false): { titulo: string; texto: string } {
  const alvo = e.chord ?? e.notes.map((n) => `${6 - n.string}ª corda${n.fret ? `, casa ${n.fret}` : ' solta'}`)[0]
  if (o.v === 'otimo') return { titulo: 'Em cheio', texto: alvo }
  if (o.motivo === 'adiantado') return { titulo: 'Adiantou', texto: alvo }
  if (o.motivo === 'atrasado') return { titulo: 'Atrasou', texto: alvo }
  if (o.motivo === 'silencio') return { titulo: tapping ? 'Passou' : 'Não ouvi', texto: `Era ${alvo}` }
  return { titulo: o.soou ? `Soou ${o.soou}` : 'Saiu abafado', texto: `Era ${alvo}${e.notes.length === 1 ? ` (${noteName(noteMidi(e.notes[0]))})` : ''}` }
}
