import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { COPY, FACTS, fill, type Key } from '../landing/copy'
import { demoChart, FIRE } from '../landing/demo'
import { LESSONS, STAGES } from '../src/data/curriculum'
import { EXERCISES } from '../src/data/exercises'
import { PEDALS } from '../src/data/pedalboards'
import { SONGS } from '../src/data/songs'
import { THEORY } from '../src/data/theory'
import { SOURCE_URL } from '../src/ui/version'

const LANDING = join(import.meta.dirname, '../landing')
const file = (name: string) => readFileSync(join(LANDING, name), 'utf8')
const html = file('index.html')
const main = file('main.ts')

describe('landing page', () => {
  it('states the real size of the content', () => {
    expect({ lessons: LESSONS.length, stages: STAGES.length, songs: SONGS.length, theory: THEORY.length, exercises: EXERCISES.length, pedals: PEDALS.length }).toEqual(FACTS)
    // The numbers written into the sentences of both languages.
    const says: [Key, number][] = [['tourText', FACTS.lessons], ['songsText', FACTS.songs], ['practiceText', FACTS.exercises], ['theoryText', FACTS.theory], ['toneText', FACTS.pedals], ['layerFretboardText', FACTS.lessons], ['layerFretboardText', FACTS.songs]]
    for (const copy of Object.values(COPY)) for (const [key, n] of says) expect(copy[key].match(/\d+/g)).toContain(String(n))
  })
  it('gives each stage its real color and number of lessons, in order', () => {
    const listed = [...main.matchAll(/icon: '(\w+)', lessons: (\d+), color: '(#\w+)'/g)].map(([, icon, n, color]) => [icon, Number(n), color])
    expect(listed).toEqual(STAGES.map((s) => [s.icon, s.lessons.length, s.color]))
  })
  it('has every text the page asks for, with the same blanks in each language', () => {
    const asked = [...html.matchAll(/data-t(?:-label)?="(\w+)"/g)].map((m) => m[1])
    expect(asked.length).toBeGreaterThan(20)
    expect(asked.filter((k) => !(k in COPY.en))).toEqual([])
    const blanks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort()
    for (const k of Object.keys(COPY.en) as Key[]) expect([k, blanks(COPY.pt[k])]).toEqual([k, blanks(COPY.en[k])])
    expect(fill('{hits} of {total}', { hits: 3, total: 4 })).toBe('3 of 4')
  })
  it('links to the same source code as the app', () => {
    const links = [...html.matchAll(/data-repo href="([^"]+)"/g)].map((m) => m[1])
    expect(links.length).toBeGreaterThan(0)
    expect(new Set(links)).toEqual(new Set([SOURCE_URL]))
  })
  it('never needs the texts of the app, which this page does not load', () => {
    const seen = new Set<string>()
    const follow = (path: string) => {
      if (seen.has(path)) return
      seen.add(path)
      for (const [, type, target] of readFileSync(path, 'utf8').matchAll(/^import (type )?.*?from '(\.[^']+)'|import\('\.[^']+'\)/gm)) {
        if (type || !target || /\.\w{3,4}$/.test(target)) continue
        const base = join(dirname(path), target)
        follow([`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find((f) => existsSync(f))!)
      }
    }
    for (const f of ['main.ts', 'stage.ts', 'listen.ts']) follow(join(LANDING, f))
    expect(seen.size).toBeGreaterThan(10)
    expect([...seen].filter((f) => f.endsWith(join('i18n', 'index.ts')))).toEqual([])
  })
  it('the demo is long enough to catch fire and mixes chords with single notes', () => {
    const { events, beats } = demoChart(2)
    expect(events.length).toBeGreaterThan(FIRE)
    expect([events.some((e) => e.chord), events.some((e) => !e.chord)]).toEqual([true, true])
    expect(events.every((e, i) => !i || e.beat > events[i - 1].beat) && events.at(-1)!.beat < beats).toBe(true)
  })
})
