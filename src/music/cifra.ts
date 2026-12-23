import type { ChartEvent } from './chart'
import { parseChordName } from './theory'

export type ChordMark = { col: number; name: string }
export type SheetLine =
  | { kind: 'secao'; text: string }
  | { kind: 'letra'; text: string; chords: ChordMark[] }
export type TabBlock = { events: ChartEvent[]; beats: number }
export type NamedTab = TabBlock & { nome: string }
export type Sheet = { lines: SheetLine[]; tabs: NamedTab[]; capo: number; chords: string[] }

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

const TAB_LINE = /^\s*(?:[eEBGDAb][#b]?)?\s*[|:]?[-0-9hpbrstvxX~/\\|().^=*<> ]*-[-0-9hpbrstvxX~/\\|().^=*<> ]*$/
const isTabLine = (l: string) => TAB_LINE.test(l) && (l.match(/-/g)?.length ?? 0) >= 4

/** Escolhe os dedos como a mão faria: fica numa posição de quatro casas e só anda quando precisa. */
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

/** Seis linhas de tablatura (Mi agudo em cima) viram eventos; o menor espaço entre notas vale meio tempo. */
export function parseTab(rows: string[]): TabBlock {
  const bodies = rows.map((r) => r.replace(/^\s*[eEBGDAb][#b]?\s*(?=[|:\-0-9])/, '').replace(/^[|:]/, ''))
  const width = Math.max(...bodies.map((b) => b.length))
  // Colunas de barra não contam como tempo.
  const isBar = Array.from({ length: width }, (_, c) => bodies.filter((b) => b[c] === '|').length >= 3)
  const time: number[] = []
  let t = 0
  for (let c = 0; c < width; c++) {
    time.push(t)
    if (!isBar[c]) t++
  }
  const columns = new Map<number, { string: number; fret: number }[]>()
  bodies.forEach((b, row) => {
    for (const m of b.matchAll(/\d+/g)) {
      const parts = m[0].length > 2 || Number(m[0]) > 24 ? [...m[0]] : [m[0]]
      parts.forEach((p, k) => {
        const at = time[m.index + k]
        columns.set(at, [...(columns.get(at) ?? []), { string: 5 - row, fret: Number(p) }])
      })
    }
  })
  // "10" e "9" na mesma batida podem começar em colunas vizinhas.
  const cols = [...columns.keys()].sort((a, b) => a - b)
  const merged: { at: number; notes: { string: number; fret: number }[] }[] = []
  for (const at of cols) {
    const prev = merged[merged.length - 1]
    const notes = columns.get(at)!
    const wide = prev?.notes.some((n) => n.fret > 9)
    if (prev && wide && at - prev.at === 1 && !notes.some((n) => prev.notes.some((p) => p.string === n.string))) prev.notes.push(...notes)
    else merged.push({ at, notes: [...notes] })
  }
  if (!merged.length) return { events: [], beats: 0 }
  const gaps = merged.slice(1).map((m, i) => m.at - merged[i].at)
  const unit = gaps.length ? Math.max(1, Math.min(...gaps)) : 2
  const fingers = finger(merged.map((m) => m.notes.map((n) => n.fret)))
  const events: ChartEvent[] = merged.map((m, i) => {
    const gap = (merged[i + 1]?.at ?? m.at + unit * 2) - m.at
    return {
      beat: ((m.at - merged[0].at) / unit) * 0.5,
      dur: (gap / unit) * 0.5,
      notes: m.notes.map((n, k) => ({ ...n, finger: fingers[i][k] })),
    }
  })
  const last = events[events.length - 1]
  return { events, beats: Math.ceil((last.beat + last.dur) / 4) * 4 }
}

export function parseSheet(input: string): Sheet {
  const src = input.replace(/\r/g, '').replace(/\t/g, '    ').replace(/ /g, ' ').split('\n')
  const lines: SheetLine[] = []
  const tabs: NamedTab[] = []
  let title = ''
  let capo = 0
  let pending: ChordMark[] | null = null
  const flush = () => {
    if (pending) lines.push({ kind: 'letra', text: '', chords: pending })
    pending = null
  }
  for (let i = 0; i < src.length; i++) {
    const line = src[i]
    if (i + 5 < src.length && src.slice(i, i + 6).every(isTabLine)) {
      flush()
      const block = parseTab(src.slice(i, i + 6))
      // Um título logo acima da tablatura é o nome dela, não uma parte da letra.
      const last = lines[lines.length - 1]
      if (last?.kind === 'secao') {
        title = last.text
        lines.pop()
      }
      const same = tabs.filter((t) => t.nome.replace(/ \d+$/, '') === (title || 'Tablatura')).length
      if (block.events.length) tabs.push({ ...block, nome: `${title || 'Tablatura'}${same ? ` ${same + 1}` : ''}` })
      i += 5
      continue
    }
    const cap = /capo(?:traste)?\D{0,20}(\d{1,2})/i.exec(line)
    if (cap) {
      capo = Math.min(11, Number(cap[1]))
      continue
    }
    if (/^\s*(tom|key|afinação|tuning)\s*:/i.test(line)) continue
    const sec = /^\s*\[([^\]]+)\]\s*(.*)$/.exec(line)
    if (sec && !parseChordName(sec[1])) {
      flush()
      title = ''
      lines.push({ kind: 'secao', text: sec[1].trim() })
      const inline = chordMarks(sec[2])
      if (inline) lines.push({ kind: 'letra', text: '', chords: inline })
      continue
    }
    const marks = chordMarks(line)
    if (marks) {
      flush()
      pending = marks
      continue
    }
    if (!line.trim()) {
      flush()
      continue
    }
    if (pending) {
      lines.push({ kind: 'letra', text: line.trimEnd(), chords: pending })
      pending = null
    } else lines.push({ kind: 'letra', text: line.trimEnd(), chords: [] })
  }
  flush()
  const chords = [...new Set(lines.flatMap((l) => (l.kind === 'letra' ? l.chords.map((c) => c.name) : [])))]
  return { lines, tabs, capo, chords }
}
