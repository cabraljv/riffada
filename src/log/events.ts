import type { Reason, Verdict } from '../audio/judge'
import type { Slip } from '../audio/slip'
import type { JudgedBy, Mode } from '../types/mode'
import type { AttemptDetail } from '../types/save'

/**
 * Everything the app records about practice. Events are only added, never rewritten.
 * To change the shape of a type, raise EVENT_VERSION and handle both shapes when reading.
 */
export const EVENT_VERSION = 2

export type Target = {
  chord?: string
  /** Strings from 0 (low E) to 5; empty in a theory question. */
  notes: { string: number; fret: number; finger: number }[]
  technique?: string
  stroke?: 'd' | 'u'
}

export type LogEvent =
  | { type: 'session'; device: { width: number; height: number; touch: boolean; language: string; timeZone: string; app: boolean } }
  | { type: 'screen'; route: string[]; ms: number }
  /** Each time someone presses Play. `tid` ties the notes to the attempt. */
  | { type: 'attempt'; tid: string; style: 'riff' | 'chords'; mode: Mode; bpm: number; speed: number; bars: number; events: number; section?: [number, number]; loop: boolean; guide: boolean; drums: boolean; click: boolean; input: string; cable: boolean; latency: number }
  | { type: 'note'; tid: string; i: number; beat: number; bar: number; target: Target; previous?: string; v: Verdict; reason?: Reason; heard?: string; offset?: number; slip?: Slip; bpm: number; mode: Mode; listening: boolean }
  | { type: 'end'; tid: string; complete: boolean; score: number | null; perfect: number; good: number; miss: number; streak: number; ms: number }
  /** The person rated themselves: never mix this with what was heard. */
  | { type: 'self-rating'; tid?: string; target: string; score: number }
  | { type: 'chord'; chord: string; how: 'heard' | 'self-rated'; ok: boolean; string?: number; heard?: string; skipped?: boolean; ms: number }
  /** Finding a note on the neck. `ok` only when it was right the first time. String from 1 (high E) to 6 (low E). */
  | { type: 'fretboard'; string: number; note: string; fret: number; how: 'heard' | 'screen'; ok: boolean; heard?: string; skipped?: boolean; ms: number }
  /** One round of an exercise from the Practice page, with the result that goes into the history. */
  | { type: 'exercise'; id: string; variant?: string; value: number; unit: 'bpm' | 'min' | 'pct'; judgedBy: JudgedBy; right?: number; total?: number; detail?: AttemptDetail }
  | { type: 'change'; from: string; to: string; how: 'heard' | 'tap'; changes: number; seconds: number; gaps: number[] }
  | { type: 'lesson'; id: string; stage: 'started' | 'step' | 'finished' | 'left'; step?: number; /** Identifies the step even if the lesson changes order. */ key?: string; score?: number; ms?: number }
  | { type: 'theory'; lesson: string; skill: string; format: string; question: string; right: boolean; ms: number }
  | { type: 'song'; action: 'added' | 'edited' | 'deleted' | 'arrangement'; id: string; title?: string; artist?: string; arrangement?: string; shift?: number | null; chords?: string[] }
  | { type: 'tool'; name: string; ms: number; data?: Record<string, number | string> }

export type LogRecord = LogEvent & {
  /** Identity of the event: sending it again to the server does not duplicate it. */
  eid: string
  version: number
  /** The moment, in milliseconds. */
  t: number
  /** Session: one opening of the app, until 30 minutes idle. */
  sid: string
  /** Where it came from: the route and whatever the page wants to add (lesson, step, song). */
  where: { route: string; [k: string]: string | number }
}

/** Running count of a skill: "chord:F", "change:C>F", "fret:5/2", "note:6/G", "theory:t-major#recipe". */
export type Skill = {
  k: string
  n: number
  right: number
  /** Among the right ones, those that were off the beat. */
  almost: number
  reasons: Partial<Record<Reason, number>>
  /** What sounded instead, when the note was wrong. */
  heard: Record<string, number>
  /** Average offset in ms: positive is late. */
  offset: number
  measured: number
  /** Last 30 answers, the newest at the end: 1 right, 0 wrong. */
  recent: string
  first: number
  last: number
}

const emptySkill = (k: string, t: number): Skill => ({ k, n: 0, right: 0, almost: 0, reasons: {}, heard: {}, offset: 0, measured: 0, recent: '', first: t, last: t })

type Strike = { k: string; ok: boolean; almost?: boolean; reason?: Reason; heard?: string; offset?: number }

/** Which skills an event exercises. Only what was checked counts, never a self-rating. */
export function strikes(e: LogEvent): Strike[] {
  if (e.type === 'theory') return [{ k: `theory:${e.skill}`, ok: e.right }]
  if (e.type === 'chord') return e.how === 'heard' ? [{ k: `chord:${e.chord}`, ok: e.ok, ...(e.heard ? { heard: e.heard } : {}) }] : []
  if (e.type === 'fretboard') return [{ k: `note:${e.string}/${e.note}`, ok: e.ok, ...(e.heard ? { heard: e.heard } : {}) }]
  // Without a single sound since the start, the problem is the cable or the volume.
  if (e.type !== 'note' || !e.listening) return []
  const base = { ok: e.v !== 'miss', almost: e.v === 'good', reason: e.reason, heard: e.heard, offset: e.offset }
  // When tapping, only the timing was checked: it says nothing about the chord or the fret.
  if (e.mode !== 'mic') return [{ k: 'rhythm:tap', ...base }]
  const out: Strike[] = [{ k: 'rhythm:guitar', ...base }]
  if (e.target.chord) {
    out.push({ k: `chord:${e.target.chord}`, ...base })
    if (e.previous && e.previous !== e.target.chord) out.push({ k: `change:${e.previous}>${e.target.chord}`, ...base })
  } else if (e.target.notes.length === 1) {
    const [n] = e.target.notes
    out.push({ k: `fret:${6 - n.string}/${n.fret}`, ...base })
  }
  if (e.target.technique) out.push({ k: `technique:${e.target.technique}`, ...base })
  return out
}

export function addStrike(h: Skill | undefined, g: Strike, t: number): Skill {
  const a = h ?? emptySkill(g.k, t)
  const measured = a.measured + (g.offset === undefined ? 0 : 1)
  return {
    ...a,
    n: a.n + 1,
    right: a.right + (g.ok ? 1 : 0),
    almost: a.almost + (g.almost ? 1 : 0),
    reasons: g.reason ? { ...a.reasons, [g.reason]: (a.reasons[g.reason] ?? 0) + 1 } : a.reasons,
    heard: g.heard && !g.ok ? { ...a.heard, [g.heard]: (a.heard[g.heard] ?? 0) + 1 } : a.heard,
    offset: g.offset === undefined ? a.offset : a.offset + (g.offset - a.offset) / measured,
    measured,
    recent: (a.recent + (g.ok ? '1' : '0')).slice(-30),
    last: t,
  }
}

/** Recent hit rate, from 0 to 1. */
export const recentRate = (h: Skill) => (h.recent ? [...h.recent].filter((c) => c === '1').length / h.recent.length : 0)

/** Weak spots of one kind, from worst to best. It needs a sample: three misses prove nothing. */
export const weakSpots = (all: Skill[], prefix: string, minimum = 8, cutoff = 0.75) =>
  all.filter((h) => h.k.startsWith(`${prefix}:`) && h.recent.length >= minimum && recentRate(h) < cutoff).sort((a, b) => recentRate(a) - recentRate(b) || b.n - a.n)

/** Where to send the person to practice a skill. null when there is no screen for it yet. */
export function practiceRoute(k: string): string[] | null {
  const [type, rest] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)]
  if (type === 'chord') return ['practice', 'cards', 'focus', rest]
  if (type === 'change') return ['practice', 'changes', ...rest.split('>')]
  if (type === 'note') return ['practice', 'notes']
  if (type === 'theory') return ['theory', rest.split('#')[0]]
  return null
}
