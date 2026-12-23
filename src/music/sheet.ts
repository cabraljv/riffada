import type { ChartEvent } from './chart'
import { parseTuning, STANDARD, type Tuning } from './tuning'
import { parseChordName, type Chord } from './theory'

export type ChordMark = { col: number; name: string }
export type SheetLine =
  | { kind: 'section'; text: string }
  | { kind: 'lyric'; text: string; chords: ChordMark[] }
  /** A stretch of tab; `tab` is its position in `tabs`. */
  | { kind: 'tab'; text: string; tab: number; rows: string[]; pm?: string }
export type TabBlock = { events: ChartEvent[]; beats: number }
/** `name` is empty when the sheet gives the tab no title; `n` tells apart tabs with the same name. */
export type NamedTab = TabBlock & { name: string; n: number }
/** `key` is the key that sounds in the recording, when the text tells it. */
export type Sheet = { lines: SheetLine[]; tabs: NamedTab[]; capo: number; chords: string[]; key: Chord | null; tuning: Tuning }

const NOISE = /^(\(?\d+x\)?|x\d+|\||\|\||\/|-|–|\(|\)|%|\.\.\.)$/i
const strip = (t: string) => t.replace(/^[([|]+/, '').replace(/[|\]]+$/, '').replace(/^([^(]*)\)+$/, '$1')

function chordMarks(line: string): ChordMark[] | null {
  const marks: ChordMark[] = []
  for (const m of line.matchAll(/\S+/g)) {
    const raw = strip(m[0])
    if (!raw || NOISE.test(m[0]) || NOISE.test(raw)) continue
    if (!parseChordName(raw)) return null
    marks.push({ col: m.index, name: raw })
  }
  return marks.length ? marks : null
}

const TAB_LINE = /^\s*(?:[eEBGDAb][#b]?)?\s*[|:]?[-0-9hpbrstvxX~/\\|().^=*<>¼½¾ ]*-[-0-9hpbrstvxX~/\\|().^=*<>¼½¾ ]*$/
/** "P.M. . . ." or "P.M.------|". */
const PALM = /^\s*P\.?\s?M\b[\s.\-–|]*(?:P\.?\s?M\b[\s.\-–|]*)*$/i
const isTabLine = (l: string) => TAB_LINE.test(l) && (l.match(/-/g)?.length ?? 0) >= 4

/** Picks fingers the way a hand would: stays in a position of four frets and only moves when it has to. */
function finger(chords: number[][]): number[][] {
  const first = chords.flat().filter((f) => f > 0).slice(0, 8)
  let pos = first.length ? Math.min(...first) : 1
  return chords.map((frets) => {
    const used = frets.filter((f) => f > 0)
    if (used.length) {
      if (Math.max(...used) > pos + 3) pos = Math.max(...used) - 3
      if (Math.min(...used) < pos) pos = Math.min(...used)
    }
    return frets.map((f) => (f === 0 ? 0 : Math.min(4, f - pos + 1)))
  })
}

const tabName = (t: string) => t.replace(/^(tab|dedilhado|tablatura)\s*[-–:]\s*/i, '')

type Column = { at: number; pm: boolean; notes: { string: number; fret: number }[] }
/**
 * Puts the notes on a time ruler, one column per step. With `narrow`, "12" takes the same room as "9": some tabs make
 * up for the second digit with fewer dashes, others do not.
 */
function timeline(bodies: string[], muted: string, narrow: boolean): Column[] {
  const width = Math.max(...bodies.map((b) => b.length))
  const digit = (b: string, c: number) => c >= 0 && /\d/.test(b[c] ?? '')
  const time: number[] = []
  let t = 0
  for (let c = 0; c < width; c++) {
    time.push(t)
    // Bar line columns do not count as time.
    const barline = bodies.filter((b) => b[c] === '|').length >= 3
    const tail = narrow && bodies.some((b) => digit(b, c) && digit(b, c + 1) && !digit(b, c - 1))
    if (!barline && !tail) t++
  }
  const columns = new Map<number, Column>()
  bodies.forEach((b, row) => {
    for (const m of b.matchAll(/\d+/g)) {
      const parts = m[0].length > 2 || Number(m[0]) > 24 ? [...m[0]] : [m[0]]
      parts.forEach((p, k) => {
        const at = time[m.index + k]
        const x = columns.get(at) ?? { at, pm: false, notes: [] }
        // A single number per string on each stroke.
        if (!x.notes.some((n) => n.string === 5 - row)) x.notes.push({ string: 5 - row, fret: Number(p) })
        x.pm ||= (muted[m.index + k] ?? ' ') !== ' '
        columns.set(at, x)
      })
    }
  })
  // "10" and "9" on the same stroke can start in neighboring columns.
  const merged: Column[] = []
  for (const x of [...columns.values()].sort((a, b) => a.at - b.at)) {
    const prev = merged[merged.length - 1]
    const wide = prev?.notes.some((n) => n.fret > 9)
    if (prev && wide && x.at - prev.at === 1 && !x.notes.some((n) => prev.notes.some((p) => p.string === n.string))) prev.notes.push(...x.notes)
    else merged.push(x)
  }
  return merged
}
const gaps = (l: Column[]) => l.slice(1).map((m, i) => m.at - l[i].at)
const gridStep = (l: Column[]) => (l.length > 1 ? Math.max(1, Math.min(...gaps(l))) : 2)
const unevenGaps = (l: Column[]) => gaps(l).filter((g) => g % gridStep(l)).length

/**
 * Six lines of tab (high E on top) become events; the smallest gap between notes is worth half a beat. `pm` is the
 * "P.M. . . ." line that comes above, column by column.
 */
export function parseTab(rows: string[], pm = ''): TabBlock {
  const bodies = rows.map((r) => r.replace(/^\s*[eEBGDAb][#b]?\s*(?=[|:\-0-9])/, '').replace(/^[|:]/, ''))
  const muted = pm.slice(rows[0].length - bodies[0].length)
  // The reading where the notes land more evenly in the bar wins.
  const [wide, narrow] = [timeline(bodies, muted, false), timeline(bodies, muted, true)]
  const merged = unevenGaps(narrow) < unevenGaps(wide) ? narrow : wide
  if (!merged.length) return { events: [], beats: 0 }
  const unit = gridStep(merged)
  const fingers = finger(merged.map((m) => m.notes.map((n) => n.fret)))
  const events: ChartEvent[] = merged.map((m, i) => {
    const gap = (merged[i + 1]?.at ?? m.at + unit * 2) - m.at
    return {
      beat: ((m.at - merged[0].at) / unit) * 0.5,
      dur: (gap / unit) * 0.5,
      notes: m.notes.map((n, k) => ({ ...n, finger: fingers[i][k] })),
      ...(m.pm ? { tech: 'pm' as const } : {}),
    }
  })
  const last = events[events.length - 1]
  return { events, beats: Math.ceil((last.beat + last.dur) / 4) * 4 }
}

/** Gathers the six lines of a stretch, even with an empty line lost in the middle. */
function takeTab(src: string[], from: number): { rows: string[]; end: number } | null {
  if (!isTabLine(src[from])) return null
  const rows: string[] = []
  let i = from
  for (; i < src.length && rows.length < 6; i++) {
    if (isTabLine(src[i])) {
      // Two "E" lines at the start: the first one was left over from another stretch.
      if (rows.length === 1 && /^\s*E/i.test(rows[0]) && /^\s*E/i.test(src[i])) rows.pop()
      rows.push(src[i])
    } else if (src[i].trim() || !isTabLine(src[i + 1] ?? '')) break
  }
  return rows.length === 6 ? { rows, end: i - 1 } : null
}

export function parseSheet(input: string): Sheet {
  // Cifra Club scatters zero-width spaces through the text.
  const src = input.replace(/[\u200b-\u200d\u2060\ufeff\u00ad\r]/g, '').replace(/\t/g, '    ').replace(/ /g, ' ').split('\n')
  const lines: SheetLine[] = []
  const tabs: NamedTab[] = []
  let title = ''
  let fresh = true
  let key: Chord | null = null
  let tuning = STANDARD
  /** Consecutive stretches of the same section ("Parte 1 de 3") are a single tab. */
  const addTab = (b: TabBlock) => {
    const prev = tabs[tabs.length - 1]
    if (prev && !fresh) {
      prev.events.push(...b.events.map((e) => ({ ...e, beat: e.beat + prev.beats })))
      prev.beats += b.beats
      return
    }
    const name = title
    tabs.push({ ...b, name, n: tabs.filter((t) => t.name === name).length + 1 })
    fresh = false
  }
  let capo = 0
  let pending: ChordMark[] | null = null
  const flush = () => {
    if (pending) lines.push({ kind: 'lyric', text: '', chords: pending })
    pending = null
  }
  let muted = ''
  for (let i = 0; i < src.length; i++) {
    const line = src[i]
    // Palm mute: the mark applies to the tab right below.
    if (PALM.test(line)) {
      muted = line.trimEnd()
      continue
    }
    const tab = takeTab(src, i)
    if (tab) {
      flush()
      const block = parseTab(tab.rows, muted)
      if (block.events.length) {
        addTab(block)
        lines.push({ kind: 'tab', text: '', tab: tabs.length - 1, rows: tab.rows, ...(muted ? { pm: muted } : {}) })
      }
      muted = ''
      i = tab.end
      continue
    }
    if (line.trim()) muted = ''
    if (isTabLine(line)) continue
    // Pasted sheets come in Portuguese or in English: the header lines and the footer are read in both when they exist
    // in both.
    const tuningLine = /^\s*\(?\s*(?:afinação|afinacao|tuning)\b\s*(?:em\b|:)?(.*)$/i.exec(line)
    const strings = tuningLine && parseTuning(tuningLine[1])
    if (strings) {
      tuning = strings
      continue
    }
    const cap = /capo(?:traste)?\D{0,20}(\d{1,2})/i.exec(line)
    if (cap) {
      capo = Math.min(11, Number(cap[1]))
      continue
    }
    const keyLine = /^\s*(?:tom|key)\s*:\s*([A-G][#b]?m?)\b/i.exec(line)
    if (keyLine) {
      key = parseChordName(keyLine[1][0].toUpperCase() + keyLine[1].slice(1))
      continue
    }
    if (/^\s*(tom|afinação|tuning)\s*:/i.test(line) || /^\s*parte \d+ de \d+\s*$/i.test(line)) continue
    const sec = /^\s*\[([^\]]+)\]\s*(.*)$/.exec(line)
    if (sec && !parseChordName(sec[1])) {
      flush()
      title = tabName(sec[1].trim())
      fresh = true
      lines.push({ kind: 'section', text: title })
      const inline = chordMarks(sec[2])
      if (inline) lines.push({ kind: 'lyric', text: '', chords: inline })
      continue
    }
    const marks = chordMarks(line)
    if (marks) {
      flush()
      pending = marks
      continue
    }
    // Copying the whole page brings menus and a footer: they stay out. The words are the ones on Cifra Club.
    if (/^\s*(composição de|colaboração e revisão|enviar cifra|dúvidas\?|comentários|mais acessados)/i.test(line) && lines.length > 4) break
    if (/^\s*capotraste\b/i.test(line) || /\(cifra verificada\)/i.test(line)) continue
    if (!line.trim()) {
      flush()
      continue
    }
    if (pending) {
      lines.push({ kind: 'lyric', text: line.trimEnd(), chords: pending })
      pending = null
    } else lines.push({ kind: 'lyric', text: line.trimEnd(), chords: [] })
  }
  flush()
  const chords = [...new Set(lines.flatMap((l) => (l.kind === 'lyric' ? l.chords.map((c) => c.name) : [])))]
  // A title left with nothing under it helps nobody.
  const full = lines.filter((l, i) => l.kind !== 'section' || (lines[i + 1] && lines[i + 1].kind !== 'section'))
  return { lines: full, tabs, capo, chords, key, tuning }
}

export type Unit = { chord?: string; index?: number; text: string }
/**
 * Splits the line into words with the chords attached to the right syllable. That way the lyrics can wrap on a narrow
 * screen without losing the place of the chord.
 */
export function layoutLine(text: string, chords: ChordMark[], from = 0): Unit[][] {
  const cuts = [...new Set([0, ...chords.map((c) => Math.min(c.col, text.length)), text.length])].sort((a, b) => a - b)
  const units: Unit[] = []
  for (let i = 0; i < cuts.length; i++) {
    const at = cuts[i]
    const here = chords.map((c, k) => ({ c, k })).filter(({ c }) => Math.min(c.col, text.length) === at)
    // Several chords at the same point (after the end of the lyrics): a space for each one.
    here.slice(0, -1).forEach(({ c, k }) => units.push({ chord: c.name, index: from + k, text: '' }))
    const last = here[here.length - 1]
    const piece = text.slice(at, cuts[i + 1] ?? at)
    if (last || piece) units.push({ ...(last ? { chord: last.c.name, index: from + last.k } : {}), text: piece })
  }
  // Split into groups that cannot break in the middle.
  const words: Unit[][] = [[]]
  for (const u of units) {
    const parts = u.text.match(/\s*\S+|\s+$/g) ?? ['']
    parts.forEach((p, k) => {
      const lead = /^\s*/.exec(p)![0]
      if (lead && words[words.length - 1].length) {
        // The space stays with the previous word; the new word starts a group.
        const group = words[words.length - 1]
        if (k === 0 && u.chord) {
          words.push([{ ...u, text: p }])
          return
        }
        group[group.length - 1].text += lead
        words.push([])
        if (p.trim()) words[words.length - 1].push({ text: p.slice(lead.length) })
        return
      }
      words[words.length - 1].push(k === 0 ? { ...u, text: p } : { text: p })
    })
    if (!u.text && u.chord) words.push([])
  }
  return words.filter((w) => w.length)
}
