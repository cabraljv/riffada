import { parseSheet } from '../../src/music/sheet'
import type { Chart } from '../../src/music/chart'
import { sectionsOf, type Section } from '../../src/music/recorded'
import type { Sheet } from './align'

/** Música pronta: durações exatas, e a sequência dá a volta. */
export const fromChart = (c: Chart): Sheet => ({ sections: sectionsOf(c), length: 'exact', repeats: true, bpm: c.bpm })

/** Cifra colada: vale a ordem dos acordes; quanto dura cada um, o áudio diz. */
export function fromText(text: string, beats = 4, bpm?: number): Sheet {
  const sections: Section[] = []
  let start: Section['start'] = 'section'
  for (const l of parseSheet(text).lines) {
    if (l.kind === 'section') start = 'section'
    if (l.kind !== 'lyric') continue
    for (const a of l.chords) {
      sections.push({ chord: a.name, beats, ...(start ? { start } : {}) })
      start = undefined
    }
    start ??= 'bar'
  }
  return { sections, length: 'approximate', repeats: false, bpm }
}
