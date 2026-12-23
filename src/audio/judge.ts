import { noteMidi, uniqueChordNames, type ChartEvent } from '../music/chart'
import { chordTones, freqToMidi, noteName, NOTES, parseChordName } from '../music/theory'
import { slip, type Slip } from './slip'
import { CHORD_OK, chordMatch, chroma, chromaOf, detectPitch, gained, newborn, noteDistance, SNAP, snapshot } from './detect'

export type Verdict = 'perfect' | 'good' | 'miss'
/** Por que uma nota não foi perfeita. */
export type Reason = 'early' | 'late' | 'note' | 'silence' | 'partial'
/** `ms` é o desvio do tempo certo: positivo é atraso. `deslize` diz qual corda falhou quando o motivo é "parcial". */
export type Outcome = { v: Verdict; reason?: Reason; heardAs?: string; ms?: number; slip?: Slip }
/** `parcial` é a parte de `bom` em que o tempo estava certo, mas uma corda falhou. */
export type Tally = { perfect: number; good: number; partial: number; miss: number; combo: number; best: number; /** Quantas em cheio seguidas: uma quase no tempo já zera. */ perfectStreak: number }
export const EMPTY_TALLY: Tally = { perfect: 0, good: 0, partial: 0, miss: 0, combo: 0, best: 0, perfectStreak: 0 }

export const WINDOW = 0.17
const GREAT = 0.075
/** Até aqui dá para dizer "a nota estava certa, mas fora do tempo". */
const REACH = 0.3

/** A palhetada aconteceu em algum ponto do bloco que a revelou: em média, no meio dele. */
export const ONSET_BACK = 0.012

type Heard = { off: number; at: number; raw: number; wrong: Map<string, number>; right: number; before: Float32Array | null; settled?: Outcome; closed?: boolean }

/**
 * Corda grave do acorde anterior soando por baixo: F5 seguido de C5 continua com cara de F5. Se tudo que entrou agora
 * é do acorde pedido e nenhuma nota dele falta, a troca foi feita.
 */
function fits(chord: string, todo: Float32Array, fresh: Float32Array): boolean {
  const tones = chordTones(parseChordName(chord)!)
  return tones.every((t) => todo[t] > 0.25) && tones.reduce((s, t) => s + fresh[t] ** 2, 0) > 0.85
}

const nameOf = (e: ChartEvent) => e.chord ?? noteName(noteMidi(e.notes[0]))

/** Compara o que a pessoa toca com o tempo e a altura de cada evento do chart. */
export class Judge {
  readonly outcomes: (Outcome | undefined)[]
  private heard: (Heard | undefined)[]
  private names: string[]
  /** Últimas notas ouvidas, com o horário sem correção. */
  private log: { raw: number; name: string }[] = []
  private misses = 0
  /** Notas que ficaram para trás quando a pessoa avançou na linha do tempo: nem certas nem erradas. */
  private passedOver = new Set<number>()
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
    const combo = o.v === 'miss' ? 0 : t.combo + 1
    this.misses = o.v === 'miss' ? this.misses + 1 : 0
    this.tally = { ...t, [o.v]: t[o.v] + 1, partial: t.partial + (o.reason === 'partial' ? 1 : 0), combo, best: Math.max(t.best, combo), perfectStreak: o.v === 'perfect' ? t.perfectStreak + 1 : 0 }
    const name = o.reason === 'note' ? o.heardAs : nameOf(this.events[i])
    const h = this.heard[i]
    if (h && name) this.log = [...this.log, { raw: h.raw, name }].slice(-6)
    this.onOutcome(i, o)
    this.recalibrate()
  }

  private isOpen(i: number) {
    return !this.outcomes[i] && !this.passedOver.has(i)
  }

  /**
   * A música vai continuar a partir do evento `i`. O que vem dali em diante será tocado de novo e perde a resposta
   * antiga; o que ficou para trás sem resposta foi pulado, não errado.
   */
  seek(i: number) {
    this.heard.forEach((h, k) => k < i && h?.settled && this.settle(k, h.settled))
    this.heard.fill(undefined)
    this.log = []
    this.misses = 0
    this.passedOver.clear()
    for (let k = 0; k < this.events.length; k++) {
      if (k >= i) this.outcomes[k] = undefined
      else if (!this.outcomes[k]) this.passedOver.add(k)
    }
    const count = (f: (o: Outcome) => boolean) => this.outcomes.filter((o) => o && f(o)).length
    this.tally = {
      perfect: count((o) => o.v === 'perfect'), good: count((o) => o.v === 'good'), miss: count((o) => o.v === 'miss'),
      partial: count((o) => o.reason === 'partial'), combo: 0, best: this.tally.best, perfectStreak: 0,
    }
  }
  /** Quantas notas a pessoa pulou e não voltou para tocar. */
  get skipped() {
    return this.passedOver.size
  }

  private timed(off: number): Outcome {
    const late = off > 0 ? 'late' : 'early'
    const ms = Math.round(off * 1000)
    if (Math.abs(off) <= GREAT) return { v: 'perfect', ms }
    return { v: Math.abs(off) <= WINDOW ? 'good' : 'miss', reason: late, ms }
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
    const i = this.nearest(now, WINDOW, (k) => this.isOpen(k))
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
    const fits = (lag: number) => this.log.filter((h) => this.events.some((e, i) => nameOf(e) === h.name && Math.abs(h.raw - lag - this.timeOf(i)) < 0.07)).length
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
    const i = this.nearest(now, REACH, (k) => this.isOpen(k) && (!this.heard[k] || this.isBrush(k)))
    if (i < 0) return
    const off = now - this.timeOf(i)
    // Uma palhetada muito perto de um evento já respondido é eco ou nota a mais, não a próxima nota.
    if (Math.abs(off) > WINDOW && this.nearest(now, 0.12, (k) => k !== i) >= 0) return
    // O que soar daqui em diante é desta nota: a errada de antes não pode pegar carona na certa de agora.
    this.heard.forEach((h, k) => h && k !== i && !this.outcomes[k] && (h.settled ? this.settle(k, h.settled) : (h.closed = true)))
    this.heard[i] = { off, at: now, raw: at, wrong: new Map(), right: 0, before: null }
    if (Math.abs(off) <= WINDOW) this.learn(off)
  }

  /**
   * Som cedo demais que não era a nota pedida: costuma ser o dedo saindo da corda. Ainda dá tempo de a nota
   * verdadeira chegar, e é ela que vale.
   */
  private isBrush(i: number) {
    const h = this.heard[i]
    return !!h && h.off < -WINDOW && !h.settled
  }

  /** Som captado agora: confere se a nota ou o acorde esperado está soando. */
  hear(samples: Float32Array, rate: number, at: number) {
    const now = at - this.lag
    for (let i = 0; i < this.events.length; i++) {
      const h = this.heard[i]
      if (!this.isOpen(i)) continue
      const e = this.events[i]
      if (!h) {
        // Ligados, slide e tapping quase não têm ataque: basta a nota aparecer na hora.
        if (e.tech && 'hpts'.includes(e.tech) && Math.abs(now - this.timeOf(i)) < WINDOW && now > this.timeOf(i) && matches(e, samples, rate)) this.settle(i, { v: 'perfect' })
        continue
      }
      if (h.closed) continue
      if (this.isBrush(i) && now > this.timeOf(i) + WINDOW) {
        const [name, voteCount] = [...h.wrong].sort((a, b) => b[1] - a[1])[0] ?? ['', 0]
        if (voteCount >= 4) {
          this.settle(i, { v: 'miss', reason: 'note', heardAs: name, ms: Math.round(h.off * 1000) })
          continue
        }
      }
      // Guarda como estava o som logo antes desta palhetada.
      h.before ??= snapshot(samples.subarray(0, samples.length - Math.round(rate * 0.028)))
      const since = now - h.at
      if (h.settled) {
        // Já se sabe que era esta. Quando a janela só tiver som novo, dá para olhar corda por corda.
        if (since >= samples.length / rate + 0.015) this.settle(i, this.detail(e, h, samples, rate))
        continue
      }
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
      if (++h.right >= 2) h.settled = this.timed(h.off)
      return
    }
    // O espectro às vezes dá o nome do harmônico. Com uma nota só soando clara, o período dela não se engana.
    const p = detectPitch(samples.subarray(samples.length - 3000), rate)
    const clear = p && p.clarity > 0.93 ? freqToMidi(p.freq) : null
    if (clear !== null && Math.abs(clear - target) < 0.5) return
    this.vote(i, h, noteName(clear ?? n.midi), since > 0.15 ? 4 : 99)
  }

  private many(i: number, e: ChartEvent, h: Heard, since: number, samples: Float32Array, rate: number) {
    if (since < 0.1) return
    // Só o som desta palhetada: com a janela inteira, a batida certa de antes perdoava a errada de agora.
    const own = snapshot(samples.subarray(samples.length - Math.min(samples.length, Math.round(since * rate))))
    // Corda solta de antes ainda vibrando suja o som: olha também só o que entrou agora.
    const fresh = gained(h.before!, own)
    if (looksLike(e, chromaOf(own, rate / SNAP), CHORD_OK * 0.7) || looksLike(e, chromaOf(fresh, rate / SNAP), CHORD_OK) || (e.chord && fits(e.chord, chromaOf(own, rate / SNAP), chromaOf(fresh, rate / SNAP)))) {
      h.settled = this.timed(h.off)
      return
    }
    const other = e.chord ? this.otherChord(e.chord, samples, rate) : null
    if (other) this.vote(i, h, other, since > 0.24 ? 4 : 99)
  }

  /** A batida certa ganha a nota cheia só se nenhuma corda falhou. Abafado e ligado somem rápido demais para conferir. */
  private detail(e: ChartEvent, h: Heard, samples: Float32Array, rate: number): Outcome {
    const settled = h.settled!
    if (settled.v === 'miss' || e.tech) return settled
    const d = slip(e.notes, h.before!, snapshot(samples), rate)
    return d ? { ...settled, v: 'good', reason: 'partial', slip: d } : settled
  }

  private vote(i: number, h: Heard, name: string, need: number) {
    const n = (h.wrong.get(name) ?? 0) + 1
    h.wrong.set(name, n)
    if (n >= need && !this.isBrush(i)) this.settle(i, { v: 'miss', reason: 'note', heardAs: name, ms: Math.round(h.off * 1000) })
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
      if (!this.isOpen(i) || now - this.timeOf(i) <= grace) continue
      const h = this.heard[i]
      if (h?.settled) {
        this.settle(i, h.settled)
        continue
      }
      const guess = h && [...h.wrong].sort((a, b) => b[1] - a[1])[0]
      this.settle(i, h ? { v: 'miss', reason: 'note', ...(guess ? { heardAs: guess[0] } : {}) } : { v: 'miss', reason: 'silence' })
    }
  }

  /** Atraso do aparelho aprendido até aqui, em segundos. */
  get delay() {
    return this.lag
  }

  get score() {
    const { perfect, good, miss } = this.tally
    const n = perfect + good + miss
    return n ? (perfect + good * 0.7) / n : 0
  }
}

const tail = (s: Float32Array) => s.subarray(s.length - 4096)

/** O som parece com as notas deste evento? `rigor` só vale para acorde com nome. */
function looksLike(e: ChartEvent, c: Float32Array, strictness: number): boolean {
  if (e.chord) return chordMatch(c, e.chord) >= strictness
  const want = [...new Set(e.notes.map((n) => noteMidi(n) % 12))]
  return want.reduce((s, n) => s + c[n], 0) / Math.sqrt(want.length) > 0.7
}

export function matches(e: ChartEvent, samples: Float32Array, rate: number): boolean {
  if (e.notes.length === 1) {
    const p = detectPitch(tail(samples), rate)
    // Bend termina dois semitons acima da casa apertada.
    return !!p && (noteDistance(p.freq, noteMidi(e.notes[0])) < 0.6 || (e.tech === 'b' && noteDistance(p.freq, noteMidi(e.notes[0]) + 2) < 0.9))
  }
  return looksLike(e, chroma(samples, rate), CHORD_OK * 0.7)
}

export type Spot = { from: number; to: number; misses: number }
/** Trecho de dois compassos com mais erros, para treinar separado. */
export function worstSpot(events: ChartEvent[], outcomes: (Outcome | undefined)[], meter: number, bars: number): Spot | null {
  const miss = Array(bars).fill(0)
  outcomes.forEach((o, i) => {
    if (o?.v === 'miss') miss[Math.floor(events[i].beat / meter)]++
  })
  if (bars <= 2) return null
  let best: Spot | null = null
  for (let b = 0; b + 2 <= bars; b++) {
    const misses = miss[b] + miss[b + 1]
    if (misses > (best?.misses ?? 1)) best = { from: b, to: b + 2, misses }
  }
  return best
}

/** Se a nota errada fica a até três casas da certa, o mais provável é o dedo na casa vizinha. */
function playedFret(o: Outcome, e: ChartEvent): number | null {
  if (e.notes.length !== 1 || e.chord || !o.heardAs) return null
  const pc = NOTES.indexOf(o.heardAs)
  if (pc < 0) return null
  const d = ((pc - (noteMidi(e.notes[0]) % 12) + 18) % 12) - 6
  const fret = e.notes[0].fret + d
  return d && Math.abs(d) <= 3 && fret >= 0 ? fret : null
}

/** Frase curta sobre a nota, para ler de relance enquanto toca. */
export function explain(o: Outcome, e: ChartEvent, tapping = false): { title: string; text: string } {
  const target = e.chord ?? e.notes.map((n) => `${6 - n.string}ª corda${n.fret ? `, casa ${n.fret}` : ' solta'}`)[0]
  if (o.v === 'perfect') return { title: 'Em cheio', text: target }
  if (o.slip) {
    const { string, how } = o.slip
    return { title: 'Quase', text: how === 'muted' ? `A ${string}ª corda não soou` : how === 'extra' ? `A ${string}ª corda não entra` : `Confira a casa da ${string}ª corda` }
  }
  if (o.reason === 'early') return { title: 'Adiantou', text: target }
  if (o.reason === 'late') return { title: 'Atrasou', text: target }
  if (o.reason === 'silence') return { title: tapping ? 'Passou' : 'Não ouvi', text: `Era ${target}` }
  const fret = playedFret(o, e)
  if (fret !== null) return { title: `Soou ${o.heardAs}`, text: fret === 0 ? `Saiu solta, era a casa ${e.notes[0].fret}` : `Saiu a casa ${fret}, era ${e.notes[0].fret ? `a ${e.notes[0].fret}` : 'a corda solta'}` }
  return { title: o.heardAs ? `Soou ${o.heardAs}` : 'Saiu abafado', text: `Era ${target}${e.notes.length === 1 ? ` (${noteName(noteMidi(e.notes[0]))})` : ''}` }
}
