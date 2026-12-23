import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { COPY, FACTS, fill, type Key } from '../landing/copy'
import { demoChart, FIRE } from '../landing/demo'
import { LESSONS, STAGES } from '../src/data/curriculum'
import { EXERCICIOS } from '../src/data/exercicios'
import { PEDAIS } from '../src/data/pedaleiras'
import { SONGS } from '../src/data/songs'
import { THEORY } from '../src/data/teoria'

const file = (name: string) => readFileSync(join(import.meta.dirname, '../landing', name), 'utf8')
const html = file('index.html')
const main = file('main.ts')

describe('landing page', () => {
  it('states the real size of the content', () => {
    expect({ lessons: LESSONS.length, stages: STAGES.length, songs: SONGS.length, theory: THEORY.length, exercises: EXERCICIOS.length, pedals: PEDAIS.length }).toEqual(FACTS)
    // The numbers written into the sentences of both languages.
    const says: [Key, number][] = [['tourText', FACTS.lessons], ['songsText', FACTS.songs], ['practiceText', FACTS.exercises], ['theoryText', FACTS.theory], ['toneText', FACTS.pedals], ['layerFretboardText', FACTS.lessons], ['layerFretboardText', FACTS.songs]]
    for (const copy of Object.values(COPY)) for (const [key, n] of says) expect(copy[key].match(/\d+/g)).toContain(String(n))
  })
  it('gives each stage its real colour and number of lessons, in order', () => {
    const listed = [...main.matchAll(/icon: '(\w+)', lessons: (\d+), color: '(#\w+)'/g)].map(([, icon, n, color]) => [icon, Number(n), color])
    expect(listed).toEqual(STAGES.map((s) => [s.icon, s.lessons.length, s.cor]))
  })
  it('has every text the page asks for, with the same blanks in each language', () => {
    const asked = [...html.matchAll(/data-t(?:-label)?="(\w+)"/g)].map((m) => m[1])
    expect(asked.length).toBeGreaterThan(20)
    expect(asked.filter((k) => !(k in COPY.en))).toEqual([])
    const blanks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort()
    for (const k of Object.keys(COPY.en) as Key[]) expect([k, blanks(COPY.pt[k])]).toEqual([k, blanks(COPY.en[k])])
    expect(fill('{hits} of {total}', { hits: 3, total: 4 })).toBe('3 of 4')
  })
  it('the demo is long enough to catch fire and mixes chords with single notes', () => {
    const { events, beats } = demoChart(2)
    expect(events.length).toBeGreaterThan(FIRE)
    expect([events.some((e) => e.chord), events.some((e) => !e.chord)]).toEqual([true, true])
    expect(events.every((e, i) => !i || e.beat > events[i - 1].beat) && events.at(-1)!.beat < beats).toBe(true)
  })
})
