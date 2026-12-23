import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Quem pode importar quem, de baixo para cima: ver docs/arquitetura.md. Import só de tipo também conta, porque prende
 * uma camada à outra do mesmo jeito na hora de mudar.
 */
const CAMADAS: Record<string, string[]> = {
  tipos: [],
  music: ['tipos'],
  data: ['tipos', 'music'],
  audio: ['tipos', 'music'],
  regras: ['tipos', 'music', 'data'],
  state: ['tipos', 'music', 'data', 'regras'],
  log: ['tipos', 'music', 'audio', 'state'],
  tocar: ['tipos', 'music', 'audio', 'log'],
  conta: ['tipos', 'music', 'state', 'log'],
  three: ['tipos', 'music', 'data'],
  ui: ['tipos', 'music', 'data', 'audio', 'regras', 'state', 'log', 'conta', 'three', 'tocar', 'router.ts'],
  pages: ['tipos', 'music', 'data', 'audio', 'regras', 'state', 'log', 'conta', 'three', 'ui', 'router.ts'],
}

/** Exceções às camadas. Está vazia desde a fase 2 do plano e é para continuar assim: mude a peça de lugar em vez de acrescentar. */
const DIVIDA: string[] = []

const SRC = resolve(import.meta.dirname, '../src')
const barra = (p: string) => p.replaceAll('\\', '/')
const arquivos = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).map(barra).filter((f) => /\.tsx?$/.test(f))
const existe = new Set(arquivos)
const texto = (f: string) => readFileSync(join(SRC, f), 'utf8')
const IMPORTA = /(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g

function importa(f: string): string[] {
  return [...texto(f).matchAll(IMPORTA)].flatMap(([, alvo]) => {
    const base = barra(relative(SRC, resolve(SRC, dirname(f), alvo)))
    return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].filter((x) => existe.has(x))
  })
}
const camada = (f: string) => f.split('/')[0]

describe('arquitetura', () => {
  it('cada camada só importa das que estão abaixo dela', () => {
    const fora = arquivos.filter((f) => CAMADAS[camada(f)]).flatMap((f) =>
      importa(f).filter((d) => camada(d) !== camada(f) && !CAMADAS[camada(f)].includes(camada(d))).map((d) => `${f} > ${d}`))
    expect([...new Set(fora)].sort()).toEqual(DIVIDA)
  })
  it('toda pasta de src tem lugar nas camadas', () => {
    expect(arquivos.filter((f) => f.includes('/')).map(camada).filter((c) => !CAMADAS[c])).toEqual([])
  })
  it('tela só ouve a guitarra por useEscuta', () => {
    // A exceção está explicada em docs/adr/0008-um-caminho-para-o-microfone.md.
    const PODE = ['ui/useEscuta.ts', 'ui/useRetorno.ts']
    expect(arquivos.filter((f) => texto(f).includes('mic.listen(') && !PODE.includes(f))).toEqual([])
  })
  it('tipos só tem tipos', () => {
    expect(arquivos.filter((f) => camada(f) === 'tipos' && /^export (?!type )|^import (?!type )/m.test(texto(f)))).toEqual([])
  })
  it('regra e sessão de tocar não conhecem React, navegador nem Zustand', () => {
    // cifraclub.ts escreve o código de um favorito, que roda no site do Cifra Club e não aqui.
    const PROIBIDO = /from '(react|zustand|three)|\b(document|localStorage|navigator|indexedDB)\./
    expect(arquivos.filter((f) => ['music', 'regras', 'tocar'].includes(camada(f)) && f !== 'music/cifraclub.ts' && PROIBIDO.test(texto(f)))).toEqual([])
  })
  it('regra de progresso e sessão de tocar recebem a hora, não olham o relógio', () => {
    expect(arquivos.filter((f) => ['regras', 'tocar'].includes(camada(f)) && /Date\.now|new Date\(\)/.test(texto(f)))).toEqual([])
  })
})
