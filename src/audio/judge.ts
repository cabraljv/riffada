import { noteMidi, uniqueChordNames, type ChartEvent } from '../music/chart'
import { chordTones, freqToMidi, noteName, NOTES, parseChordName } from '../music/theory'
import { slip, type Slip } from './slip'
import { CHORD_OK, chordMatch, chroma, chromaOf, detectPitch, gained, newborn, noteDistance, SNAP, snapshot } from './detect'

export type Verdict = 'perfect' | 'good' | 'miss'
/** Why a note was not perfect. */
export type Reason = 'early' | 'late' | 'note' | 'silence' | 'partial'
/**
 * `ms` is the offset from the right time: positive is late. `slip` tells which string failed when the reason is
 * "partial".
 */
export type Outcome = { v: Verdict; reason?: Reason; heardAs?: string; ms?: number; slip?: Slip }
/** `partial` is the share of `good` where the timing was right but a string failed. */
export type Tally = { perfect: number; good: number; partial: number; miss: number; combo: number; best: number; /** How many spot on in a row: one that is only nearly on time already resets it. */ perfectStreak: number }
export const EMPTY_TALLY: Tally = { perfect: 0, good: 0, partial: 0, miss: 0, combo: 0, best: 0, perfectStreak: 0 }

export const WINDOW = 0.17
const GREAT = 0.075
/** Up to here it is possible to say "the note was right, but off the beat". */
const REACH = 0.3

/** Seconds after the strum to say that a string failed. */
const CONFIRM = 0.36

/** The stroke happened somewhere in the block that revealed it: on average, in the middle. */
export const ONSET_BACK = 0.012

type Heard = { off: number; at: number; raw: number; wrong: Map<string, number>; right: number; before: Float32Array | null; settled?: Outcome; closed?: boolean; /** A string seems to have failed: it still has to be confirmed. */ doubt?: boolean }

/**
 * A low string from the previous chord ringing underneath: F5 followed by C5 still looks like F5. If everything that
 * just came in belongs to the chord asked for and none of its notes is missing, the change was made.
 */
function fits(chord: string, todo: Float32Array, fresh: Float32Array): boolean {
  const tones = chordTones(parseChordName(chord)!)
  return tones.every((t) => todo[t] > 0.25) && tones.reduce((s, t) => s + fresh[t] ** 2, 0) > 0.85
}

const nameOf = (e: ChartEvent) => e.chord ?? noteName(noteMidi(e.notes[0]))

/** Compares what the person plays with the time and the pitch of each event in the chart. */
export class Judge {
  readonly outcomes: (Outcome | undefined)[]
  private heard: (Heard | undefined)[]
  private names: string[]
  /** Last notes heard, with the uncorrected time. */
  private log: { raw: number; name: string }[] = []
  private misses = 0
  /** Notes left behind when the person moved ahead on the timeline: neither right nor wrong. */
  private passedOver = new Set<number>()
  /** Has any sound or tap arrived yet? Silence from the start is a loose cable, not a mistake. */
  awake = false
  tally: Tally = { ...EMPTY_TALLY }
  /**
   * `timeOf` takes the index of the event and returns its time in seconds. `lag` is the initial delay of the device
   * (Bluetooth headphones easily go over 100 ms).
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
   * The song will go on from event `i`. What comes from there on will be played again and loses its old answer; what
   * was left behind with no answer was skipped, not missed.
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
  /** How many notes the person skipped and did not come back to play. */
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

  /** A tap on the screen or a key: only the timing counts. */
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
   * If almost everything is wrong but the notes heard match the song at some other delay, it is the clock of the device
   * that is off, not the person.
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

  /** A stroke heard on the audio input. The delay that is left is learned little by little. */
  onset(at: number) {
    this.awake = true
    const now = at - this.lag
    const i = this.nearest(now, REACH, (k) => this.isOpen(k) && (!this.heard[k] || this.isBrush(k)))
    if (i < 0) return
    const off = now - this.timeOf(i)
    // A stroke very close to an event already answered is an echo or an extra note, not the next one.
    if (Math.abs(off) > WINDOW && this.nearest(now, 0.12, (k) => k !== i) >= 0) return
    // Whatever sounds from here on belongs to this note: the wrong one from before cannot ride on the right one of now.
    this.heard.forEach((h, k) => h && k !== i && !this.outcomes[k] && (h.settled ? this.settle(k, h.settled) : (h.closed = true)))
    this.heard[i] = { off, at: now, raw: at, wrong: new Map(), right: 0, before: null }
  }

  /**
   * A sound far too early that was not the note asked for: usually the finger leaving the string. There is still time
   * for the real note to arrive, and that is the one that counts.
   */
  private isBrush(i: number) {
    const h = this.heard[i]
    return !!h && h.off < -WINDOW && !h.settled
  }

  /** Sound captured now: checks whether the expected note or chord is sounding. */
  hear(samples: Float32Array, rate: number, at: number) {
    const now = at - this.lag
    for (let i = 0; i < this.events.length; i++) {
      const h = this.heard[i]
      if (!this.isOpen(i)) continue
      const e = this.events[i]
      if (!h) {
        // Hammer-ons, pull-offs, slides and tapping have almost no attack: the note only has to show up on time.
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
      // Keeps how the sound was right before this stroke.
      h.before ??= snapshot(samples.subarray(0, samples.length - Math.round(rate * 0.028)))
      const since = now - h.at
      if (h.settled) {
        // It is already known to be this one. Once the window only holds new sound, each string can be looked at.
        if (since < samples.length / rate + 0.015) continue
        // A slow hand takes 0.1 s to go across the strings, and the last one has not filled the window yet. If something
        // seems to have failed, the reading that counts is the later one.
        if (h.doubt && since < CONFIRM) continue
        const o = this.detail(e, h, samples, rate)
        if (o.slip && !h.doubt) h.doubt = true
        else this.settle(i, o)
        continue
      }
      if (e.notes.length === 1) this.single(i, e, h, since, samples, rate)
      else this.many(i, e, h, since, samples, rate)
    }
  }

  /**
   * Only the right note teaches the delay: learning from the wrong one, in a stretch full of notes, pushed the clock
   * until nothing matched any more.
   */
  private gotIt(h: Heard) {
    h.settled = this.timed(h.off)
    if (Math.abs(h.off) <= WINDOW) this.learn(h.off)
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
      if (++h.right >= 2) this.gotIt(h)
      return
    }
    // The spectrum sometimes gives the name of the harmonic. With a single clear note sounding, its period does not
    // lie.
    const p = detectPitch(samples.subarray(samples.length - 3000), rate)
    const clear = p && p.clarity > 0.93 ? freqToMidi(p.freq) : null
    if (clear !== null && Math.abs(clear - target) < 0.5) return
    this.vote(i, h, noteName(clear ?? n.midi), since > 0.15 ? 4 : 99)
  }

  private many(i: number, e: ChartEvent, h: Heard, since: number, samples: Float32Array, rate: number) {
    if (since < 0.1) return
    // Only the sound of this stroke: with the whole window, the right strum from before forgave the wrong one of now.
    const own = snapshot(samples.subarray(samples.length - Math.min(samples.length, Math.round(since * rate))))
    // An open string still ringing from before muddies the sound: also look only at what just came in.
    const fresh = gained(h.before!, own)
    if (looksLike(e, chromaOf(own, rate / SNAP), CHORD_OK * 0.7) || looksLike(e, chromaOf(fresh, rate / SNAP), CHORD_OK) || (e.chord && fits(e.chord, chromaOf(own, rate / SNAP), chromaOf(fresh, rate / SNAP)))) {
      this.gotIt(h)
      return
    }
    const other = e.chord ? this.otherChord(e.chord, samples, rate) : null
    if (other) this.vote(i, h, other, since > 0.24 ? 4 : 99)
  }

  /** A right strum only gets the full score if no string failed. Palm mutes and slurs fade too fast to check. */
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

  /** Which chord of this song sounded in place of the one asked for. */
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

  /** Events that went by with no answer become misses. */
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

  /** Delay of the device learned so far, in seconds. */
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

/** Does the sound look like the notes of this event? `strictness` only applies to a named chord. */
function looksLike(e: ChartEvent, c: Float32Array, strictness: number): boolean {
  if (e.chord) return chordMatch(c, e.chord) >= strictness
  const want = [...new Set(e.notes.map((n) => noteMidi(n) % 12))]
  return want.reduce((s, n) => s + c[n], 0) / Math.sqrt(want.length) > 0.7
}

export function matches(e: ChartEvent, samples: Float32Array, rate: number): boolean {
  if (e.notes.length === 1) {
    const p = detectPitch(tail(samples), rate)
    // A bend ends two semitones above the fretted note.
    return !!p && (noteDistance(p.freq, noteMidi(e.notes[0])) < 0.6 || (e.tech === 'b' && noteDistance(p.freq, noteMidi(e.notes[0]) + 2) < 0.9))
  }
  return looksLike(e, chroma(samples, rate), CHORD_OK * 0.7)
}

export type Spot = { from: number; to: number; misses: number }
/** The two-bar section with the most mistakes, to practice on its own. */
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

/** If the wrong note is up to three frets from the right one, the finger was most likely on a neighboring fret. */
export function playedFret(o: Outcome, e: Pick<ChartEvent, 'chord' | 'notes'>): number | null {
  if (e.notes.length !== 1 || e.chord || !o.heardAs) return null
  const pc = NOTES.indexOf(o.heardAs)
  if (pc < 0) return null
  const d = ((pc - (noteMidi(e.notes[0]) % 12) + 18) % 12) - 6
  const fret = e.notes[0].fret + d
  return d && Math.abs(d) <= 3 && fret >= 0 ? fret : null
}
