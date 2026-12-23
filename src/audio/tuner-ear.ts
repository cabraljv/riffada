import { freqToMidi, TUNING } from '../music/theory'
import { rms } from './detect'

/**
 * Which note sounded, with its octave. The ear of the game compares spectra and sometimes gives the name of a harmonic;
 * when there is a single clear note, the measured pitch does not lie. `exact` tells whether that was the case.
 */
export function whatSounded(f: { samples: Float32Array; rate: number }, guess: number): { midi: number; exact: boolean } {
  const sound = hearString(f.samples, f.rate, 1250)
  return sound && sound.clarity > 0.9 ? { midi: Math.round(freqToMidi(sound.freq)), exact: true } : { midi: guess, exact: false }
}

/** What the tuner sees in each block of the audio input. */
export type Frame = { samples: Float32Array; rate: number; onset: boolean; at: number }
export type Phase = 'tune' | 'check' | 'ready'
export type Reading = {
  phase: Phase
  /** The string whose turn it is, 0 = 6th. */
  string: number
  /** Distance to the right note, in cents. null with no recent note. */
  cents: number | null
  /** The string is sounding right now; without this, `cents` is the last reading. */
  sounding: boolean
  inTune: boolean
  /** How much of the steady note is done, from 0 to 1. */
  held: number
  /** During the check, the meter only shows up if the string has moved. */
  meter: boolean
  /** Strings already settled in this round. */
  done: boolean[]
  /** The current string has just been tuned: the screen celebrates before moving on to the next. */
  passed: boolean
  /** A string that was already ready sounded, not the current one. */
  ready: number | null
}

/** Within this the string is in tune. */
export const IN_TUNE = 6
/** More slack while checking: a real string starts some 10 cents sharp and only settles after a second. */
const CHECK_TOLERANCE = 14
/** Seconds of steady note to move on to the next string. */
const HOLD_TIME = 1
/** The start of the stroke sounds sharper and still carries the previous string. */
const ATTACK_TIME = 0.12
/**
 * While tuning, wait longer: a real string drops some 10 cents right after the attack, and the settled sound is the one
 * that counts.
 */
const SETTLE_TIME = 0.3
/** How much the reading can vary and still count as a still note. */
const STEADY = 5
/**
 * A pause with the string shown as ready. Without it, the person does not even notice the change and plays the same one
 * again.
 */
const CELEBRATE_TIME = 1.1
/** Readings that count: close to 0.4 s, as calm as a tuner pedal. */
const WINDOW = 9
/** How long the last reading stays on screen after the string dies. */
const REMEMBER_TIME = 1.6

/**
 * Pitch of a string (YIN), with a longer window than the detector of the game: here precision matters more than speed.
 * It measures over as many periods as fit, which divides the error by that number.
 */
export function hearString(x: Float32Array, rate: number, highest = 750): { freq: number; clarity: number } | null {
  const maxLag = Math.floor(rate / 55)
  const minLag = Math.floor(rate / highest)
  const w = Math.min(4096, x.length - maxLag - 1)
  const from = x.length - w - maxLag - 1
  let mean = 0
  for (let i = from; i < x.length; i++) mean += x[i]
  mean /= x.length - from
  let energy = 0
  for (let i = from; i < x.length; i++) energy += (x[i] - mean) ** 2
  // A guitar with weak pickups, straight into the sound card, comes in very low. What tells a note from hiss is the
  // clarity.
  if (Math.sqrt(energy / (x.length - from)) < 0.0008) return null
  const raw = new Float32Array(maxLag + 1)
  const d = new Float32Array(maxLag + 1)
  let running = 0
  d[0] = 1
  for (let lag = 1; lag <= maxLag; lag++) {
    let acc = 0
    for (let i = from; i < from + w; i++) {
      const diff = x[i] - x[i + lag]
      acc += diff * diff
    }
    raw[lag] = acc
    running += acc
    d[lag] = running ? (acc * lag) / running : 1
  }
  let lowest = 1
  for (let i = minLag; i < maxLag; i++) lowest = Math.min(lowest, d[i])
  if (lowest > 0.25) return null
  // The first valley almost as deep as the deepest one wins: the next ones are just multiples of the period.
  let lag = -1
  for (let i = minLag; i < maxLag; i++) {
    if (d[i] > lowest + 0.08 || d[i] > d[i + 1] || d[i] > d[i - 1]) continue
    lag = i
    break
  }
  if (lag < 1) return null
  const refine = (i: number) => {
    const [a, b, c] = [raw[i - 1], raw[i], raw[i + 1]]
    const den = a - 2 * b + c
    return i + (den > 0 ? (0.5 * (a - c)) / den : 0)
  }
  let period = refine(lag)
  for (let k = 2; (k + 0.1) * period < maxLag - 1; k++) {
    let i = Math.round(k * period)
    while (i > 1 && raw[i - 1] < raw[i]) i--
    while (i < maxLag - 1 && raw[i + 1] < raw[i]) i++
    const p = refine(i) / k
    if (Math.abs(p / period - 1) > 0.01) break
    period = p
  }
  return { freq: rate / period, clarity: 1 - lowest }
}

/** Strength of a frequency in the stretch (Goertzel). */
function strength(x: Float32Array, rate: number, f: number): number {
  const k = 2 * Math.cos((2 * Math.PI * f) / rate)
  let a = 0
  let b = 0
  for (let i = 0; i < x.length; i++) {
    // The window keeps the loud note from leaking into the neighboring frequencies.
    const c = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (x.length - 1))) + k * a - b
    b = a
    a = c
  }
  return Math.sqrt(Math.max(0, a * a + b * b - k * a * b))
}
/**
 * The 5th string, as it dies, leaves its 3rd harmonic for last, and that is identical to the open 1st (and the 6th, to
 * the 2nd). If there is still sound a third of the way down, it is the low one that is sounding.
 */
export function isHarmonic(x: Float32Array, rate: number, freq: number): boolean {
  const s = x.subarray(-4096)
  return Math.max(strength(s, rate, freq / 3), strength(s, rate, (freq * 2) / 3)) > strength(s, rate, freq) * 0.06
}

/**
 * Cents to the note of the string. An octave above also counts: it is the harmonic at fret 12, or the detector hearing
 * only that.
 */
export function centsTo(freq: number, midi: number): number {
  const c = (freqToMidi(freq) - midi) * 100
  for (const octave of [1200, -1200]) if (Math.abs(c - octave) < 120) return c - octave
  return c
}

/**
 * Tunes one string at a time, from the 6th to the 1st, and moves on by itself when the note holds steady. At the end it
 * asks for all six again: tightening one string loosens the others.
 */
export class TunerEar {
  private phase: Phase = 'tune'
  private string = 0
  private done = Array<boolean>(6).fill(false)
  private meter = true
  private recent: number[] = []
  private cents: number | null = null
  private seenAt = -Infinity
  private readAt = -Infinity
  private attackAt = -Infinity
  private held = 0
  private offTime = 0
  private deaf = -Infinity
  /**
   * Volume of what is left when nobody plays. A pickup near a power outlet hums at 60 Hz, which is a clean and constant
   * note.
   */
  private floor = 0.0015
  private other = -1
  private movesOnAt: number | null = null
  private ready: number | null = null
  private switching = 0
  /** After moving on, the previous string is still sounding: it is not the new one out of tune. */
  private rest: number | null = null

  /**
   * `target` is the note of each open string. With `check`, playing all six is enough: the meter only opens on the one
   * that is off.
   */
  constructor(private target: number[] = TUNING, check = false) {
    if (!check) return
    this.phase = 'check'
    this.meter = false
  }

  get state(): Reading {
    const { phase, string, cents, meter } = this
    return { phase, string, cents, meter, held: this.held, done: [...this.done], passed: this.movesOnAt !== null, ready: this.ready, sounding: cents !== null && this.readAt - this.seenAt < 0.25, inTune: cents !== null && Math.abs(cents) <= IN_TUNE }
  }

  /** Goes straight to a string. Someone who picks a string wants to tune, not to check. */
  pick(string: number) {
    this.phase = 'tune'
    this.done[string] = false
    this.goTo(string, true)
  }
  restart() {
    this.phase = 'tune'
    this.done.fill(false)
    this.goTo(0, true)
  }
  /** The app is about to play a note and cannot listen to itself. */
  ignoreUntil(until: number) {
    this.deaf = until
    this.clear()
  }

  /**
   * The person played another string that is still missing: follow them instead of insisting on the current one. A
   * string already done does not count, because a very loose string sounds like the lower one next to it.
   */
  private follow(freq: number, dt: number, f: Frame): boolean {
    let other = Math.abs(centsTo(freq, this.target[this.string])) < 150 ? -1 : this.target.findIndex((m, i) => i !== this.string && !this.done[i] && Math.abs(centsTo(freq, m)) < 60)
    if (other >= 4 && isHarmonic(f.samples, f.rate, freq)) other = -1
    this.switching = other >= 0 && other === this.other ? this.switching + dt : 0
    this.other = other
    if (this.switching < (this.meter ? 0.3 : 0.12)) return false
    this.goTo(other, this.phase === 'tune')
    return true
  }
  private clear() {
    this.other = -1
    this.ready = this.movesOnAt = null
    this.switching = 0
    this.recent = []
    this.cents = null
    this.held = this.offTime = 0
  }
  private goTo(string: number, meter: boolean) {
    this.string = string
    this.meter = meter
    this.clear()
  }
  private moveOn() {
    this.done[this.string] = true
    this.rest = this.target[this.string]
    const missing = [1, 2, 3, 4, 5].map((n) => (this.string + n) % 6).find((i) => !this.done[i])
    if (missing !== undefined) return this.goTo(missing, this.phase === 'tune')
    if (this.phase === 'check') {
      this.phase = 'ready'
      return
    }
    this.phase = 'check'
    this.done.fill(false)
    this.goTo(0, false)
  }

  hear(f: Frame): Reading {
    if (this.phase === 'ready' || f.at < this.deaf) return this.state
    if (this.movesOnAt !== null) {
      if (f.at >= this.movesOnAt) this.moveOn()
      return this.state
    }
    if (f.onset) {
      this.attackAt = f.at
      this.rest = null
      this.recent = []
    }
    // Two blocks per reading are enough for the eye and spare the processor.
    const elapsed = f.at - this.readAt
    if (elapsed < 0.04) return this.state
    this.readAt = f.at
    if (f.at - this.seenAt > REMEMBER_TIME) {
      this.cents = this.ready = null
      this.recent = []
    }
    const volume = rms(f.samples.subarray(-4096))
    this.floor = Math.min(0.0015, Math.max(volume, 0.0001), this.floor * 1.004)
    if (f.at - this.attackAt < (this.meter ? SETTLE_TIME : ATTACK_TIME) || volume < this.floor * 2.2) return this.state
    const sound = hearString(f.samples, f.rate)
    // A short dropout erases nothing: the string is still sounding and the person has a hand on the tuner peg.
    if (!sound) return this.state
    if (this.rest !== null && Math.abs(centsTo(sound.freq, this.rest)) < 80) return this.state
    const dt = Math.min(elapsed, 0.1)
    if (this.follow(sound.freq, dt, f)) return this.state
    let now = centsTo(sound.freq, this.target[this.string])
    if (Math.abs(now - 1902) < 60 && isHarmonic(f.samples, f.rate, sound.freq)) now -= 1902
    this.seenAt = f.at
    // Playing a ready string again is checking it, not the current one being very loose. Telling the person to tighten
    // here would snap the string.
    const ready = Math.abs(now) < 150 ? -1 : this.target.findIndex((m, i) => i !== this.string && this.done[i] && Math.abs(centsTo(sound.freq, m)) < 40)
    if (ready >= 0) {
      this.clear()
      this.ready = ready
      return this.state
    }
    this.ready = null
    this.recent = [...this.recent.slice(1 - WINDOW), now]
    if (this.recent.length < 3) return this.state
    const order = [...this.recent].sort((a, b) => a - b)
    const middle = order[order.length >> 1]
    // Moves slowly toward the new reading, except when it is far away: then it is another note.
    const cents = (this.cents = this.cents === null || Math.abs(middle - this.cents) > 40 ? middle : this.cents + (middle - this.cents) * 0.3)
    if (Math.abs(cents) <= (this.meter ? IN_TUNE : CHECK_TOLERANCE)) {
      this.offTime = 0
      if (!this.meter) {
        this.held = Math.min(1, this.held + dt / 0.08)
        if (this.held >= 1) this.moveOn()
        return this.state
      }
      // A note that is still sliding does not count, even when it passes through the right place.
      if (this.recent.length < WINDOW - 2 || order[order.length - 1] - order[0] > STEADY) return this.state
      this.held = Math.min(1, this.held + dt / HOLD_TIME)
      if (this.held >= 1) this.movesOnAt = f.at + CELEBRATE_TIME
    } else {
      // Leaving by a little only takes some of it back: starting from zero at every wobble is tiring.
      this.held = Math.abs(cents) > IN_TUNE * 2 ? 0 : Math.max(0, this.held - dt * 2)
      // Too far away is another string, not this one out of tune.
      if (!this.meter && Math.abs(cents) < 250 && (this.offTime += dt) > 0.6) this.meter = true
    }
    return this.state
  }
}
