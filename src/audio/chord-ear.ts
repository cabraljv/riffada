import { CHORD_OK, chordMatch, chroma, chromaOf, gained, SNAP, snapshot } from './detect'

type Frame = { samples: Float32Array; rate: number; onset: boolean; at: number }
export type ChordHeard = { ok: true; at: number } | { ok: false; name: string }

/**
 * Checks one chord at a time. It only answers to a new pick stroke: a string still ringing from the previous chord does
 * not become the next card. It looks at the overall sound, not string by string: E5 and E, for instance, still pass for
 * each other.
 */
export class ChordEar {
  private born = -1
  private before: Float32Array | null = null
  private good = 0
  private last = -1
  private votes = new Map<string, number>()
  private told = false

  reset() {
    this.born = -1
  }

  feed(f: Frame, want: string, others: string[]): ChordHeard | null {
    if (f.onset) {
      this.born = f.at
      this.before = snapshot(f.samples.subarray(0, f.samples.length - Math.round(f.rate * 0.028)))
      this.good = 0
      this.told = false
      this.votes.clear()
    }
    const since = f.at - this.born
    if (this.born < 0 || !this.before || since < 0.1 || since > 1.4 || f.at - this.last < 0.035) return null
    this.last = f.at
    const now = chroma(f.samples, f.rate)
    const span = Math.min(f.samples.length, Math.round(since * f.rate))
    const fresh = chromaOf(gained(this.before, snapshot(f.samples.subarray(f.samples.length - span))), f.rate / SNAP)
    const score = Math.max(since > 0.15 ? chordMatch(now, want) : 0, chordMatch(fresh, want))
    this.good = score >= CHORD_OK ? this.good + 1 : 0
    if (this.good >= 2) {
      const at = this.born
      this.reset()
      return { ok: true, at }
    }
    if (this.told || since < 0.35) return null
    let best = ''
    let top = 0.62
    for (const n of others) {
      const s = n === want ? 0 : chordMatch(now, n)
      if (s > top) {
        top = s
        best = n
      }
    }
    if (!best) return null
    const v = (this.votes.get(best) ?? 0) + 1
    this.votes.set(best, v)
    if (v < 5) return null
    this.told = true
    return { ok: false, name: best }
  }
}
