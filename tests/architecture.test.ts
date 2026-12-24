import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Who can import whom, from the bottom up: see docs/architecture.md. A type-only import counts too, because it ties one
 * layer to the other just the same when something has to change.
 */
const LAYERS: Record<string, string[]> = {
  types: [],
  legacy: ['types'],
  music: ['types'],
  i18n: ['types', 'music'],
  data: ['types', 'music', 'i18n'],
  audio: ['types', 'music'],
  rules: ['types', 'music', 'data'],
  state: ['types', 'legacy', 'music', 'data', 'rules'],
  log: ['types', 'music', 'audio', 'state'],
  play: ['types', 'music', 'audio', 'log'],
  account: ['types', 'legacy', 'music', 'state', 'log'],
  three: ['types', 'music', 'data'],
  ui: ['types', 'music', 'i18n', 'data', 'audio', 'rules', 'state', 'log', 'account', 'three', 'play', 'router.ts'],
  pages: ['types', 'music', 'i18n', 'data', 'audio', 'rules', 'state', 'log', 'account', 'three', 'ui', 'router.ts'],
}

/** Exceptions to the layers. Empty since phase 2 of the plan, and it should stay so: move the piece instead of adding here. */
const DEBT: string[] = []

const SRC = resolve(import.meta.dirname, '../src')
const slashes = (p: string) => p.replaceAll('\\', '/')
const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).map(slashes).filter((f) => /\.tsx?$/.test(f))
const exists = new Set(files)
const source = (f: string) => readFileSync(join(SRC, f), 'utf8')
const IMPORT_RE = /(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g

function importsOf(f: string): string[] {
  return [...source(f).matchAll(IMPORT_RE)].flatMap(([, target]) => {
    const base = slashes(relative(SRC, resolve(SRC, dirname(f), target)))
    return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].filter((x) => exists.has(x))
  })
}
const layerOf = (f: string) => f.split('/')[0]

describe('architecture', () => {
  it('each layer only imports from the ones below it', () => {
    const violations = files.filter((f) => LAYERS[layerOf(f)]).flatMap((f) =>
      importsOf(f).filter((d) => layerOf(d) !== layerOf(f) && !LAYERS[layerOf(f)].includes(layerOf(d))).map((d) => `${f} > ${d}`))
    expect([...new Set(violations)].sort()).toEqual(DEBT)
  })
  it('every folder of src has a place in the layers', () => {
    expect(files.filter((f) => f.includes('/')).map(layerOf).filter((c) => !LAYERS[c])).toEqual([])
  })
  it('a screen only hears the guitar through useListen', () => {
    // The exception is explained in docs/adr/0008-one-path-to-the-microphone.md.
    const ALLOWED = ['ui/useListen.ts', 'ui/useMonitor.ts']
    expect(files.filter((f) => source(f).includes('mic.listen(') && !ALLOWED.includes(f))).toEqual([])
  })
  it('types only has types', () => {
    expect(files.filter((f) => layerOf(f) === 'types' && /^export (?!type )|^import (?!type )/m.test(source(f)))).toEqual([])
  })
  it('rules and the play session know nothing of React, the browser or Zustand', () => {
    // cifraclub.ts writes the code of a bookmarklet, which runs on the Cifra Club site and not here.
    const FORBIDDEN = /from '(react|zustand|three)|\b(document|localStorage|navigator|indexedDB)\./
    expect(files.filter((f) => ['music', 'rules', 'play'].includes(layerOf(f)) && f !== 'music/cifraclub.ts' && FORBIDDEN.test(source(f)))).toEqual([])
  })
  it('progress rules and the play session are given the time, they do not look at the clock', () => {
    expect(files.filter((f) => ['rules', 'play'].includes(layerOf(f)) && /Date\.now|new Date\(\)/.test(source(f)))).toEqual([])
  })
})
