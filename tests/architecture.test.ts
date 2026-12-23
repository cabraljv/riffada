import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Quem pode importar quem, de baixo para cima: ver docs/arquitetura.md. Import só de tipo também conta, porque prende
 * uma camada à outra do mesmo jeito na hora de mudar.
 */
const LAYERS: Record<string, string[]> = {
  types: [],
  legacy: ['types'],
  music: ['types'],
  data: ['types', 'music'],
  audio: ['types', 'music'],
  rules: ['types', 'music', 'data'],
  state: ['types', 'legacy', 'music', 'data', 'rules'],
  log: ['types', 'music', 'audio', 'state'],
  play: ['types', 'music', 'audio', 'log'],
  account: ['types', 'legacy', 'music', 'state', 'log'],
  three: ['types', 'music', 'data'],
  ui: ['types', 'music', 'data', 'audio', 'rules', 'state', 'log', 'account', 'three', 'play', 'router.ts'],
  pages: ['types', 'music', 'data', 'audio', 'rules', 'state', 'log', 'account', 'three', 'ui', 'router.ts'],
}

/** Exceções às camadas. Está vazia desde a fase 2 do plano e é para continuar assim: mude a peça de lugar em vez de acrescentar. */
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

describe('arquitetura', () => {
  it('cada camada só importa das que estão abaixo dela', () => {
    const violations = files.filter((f) => LAYERS[layerOf(f)]).flatMap((f) =>
      importsOf(f).filter((d) => layerOf(d) !== layerOf(f) && !LAYERS[layerOf(f)].includes(layerOf(d))).map((d) => `${f} > ${d}`))
    expect([...new Set(violations)].sort()).toEqual(DEBT)
  })
  it('toda pasta de src tem lugar nas camadas', () => {
    expect(files.filter((f) => f.includes('/')).map(layerOf).filter((c) => !LAYERS[c])).toEqual([])
  })
  it('tela só ouve a guitarra por useEscuta', () => {
    // A exceção está explicada em docs/adr/0008-um-caminho-para-o-microfone.md.
    const ALLOWED = ['ui/useListen.ts', 'ui/useMonitor.ts']
    expect(files.filter((f) => source(f).includes('mic.listen(') && !ALLOWED.includes(f))).toEqual([])
  })
  it('tipos só tem tipos', () => {
    expect(files.filter((f) => layerOf(f) === 'types' && /^export (?!type )|^import (?!type )/m.test(source(f)))).toEqual([])
  })
  it('regra e sessão de tocar não conhecem React, navegador nem Zustand', () => {
    // cifraclub.ts escreve o código de um favorito, que roda no site do Cifra Club e não aqui.
    const FORBIDDEN = /from '(react|zustand|three)|\b(document|localStorage|navigator|indexedDB)\./
    expect(files.filter((f) => ['music', 'rules', 'play'].includes(layerOf(f)) && f !== 'music/cifraclub.ts' && FORBIDDEN.test(source(f)))).toEqual([])
  })
  it('regra de progresso e sessão de tocar recebem a hora, não olham o relógio', () => {
    expect(files.filter((f) => ['rules', 'play'].includes(layerOf(f)) && /Date\.now|new Date\(\)/.test(source(f)))).toEqual([])
  })
})
