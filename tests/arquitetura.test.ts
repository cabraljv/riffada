import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Quem pode importar quem, de baixo para cima: ver docs/arquitetura.md. Import só de tipo também conta, porque prende
 * uma camada à outra do mesmo jeito na hora de mudar.
 */
const CAMADAS: Record<string, string[]> = {
  music: [],
  data: ['music'],
  audio: ['music'],
  state: ['music', 'data', 'audio'],
  log: ['music', 'audio', 'state'],
  conta: ['music', 'state', 'log'],
  three: ['music', 'data'],
  ui: ['music', 'data', 'audio', 'state', 'log', 'conta', 'three', 'router.ts'],
  pages: ['music', 'data', 'audio', 'state', 'log', 'conta', 'three', 'ui', 'router.ts'],
}

/** Dívida conhecida. Só pode diminuir: ao consertar um caso, apague a linha. Não acrescente. */
const DIVIDA = [
  'data/teoria/tipos.ts > audio/teoria-sons.ts',
  'log/useTela.ts > router.ts',
  'music/cifraclub.ts > state/progress.ts',
  'music/escada.ts > audio/modo.ts',
  'music/evolucao.ts > audio/modo.ts',
  'music/setlist.ts > data/exercicios.ts',
  'music/setlist.ts > data/songs/index.ts',
  'music/setlist.ts > data/teoria/index.ts',
  'music/setlist.ts > data/types.ts',
  'music/setlist.ts > state/progress.ts',
  'music/simplify.ts > state/progress.ts',
  'three/guitar-scene.ts > ui/fingers.ts',
]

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
    // As duas exceções estão explicadas em docs/adr/0008-um-caminho-para-o-microfone.md.
    const PODE = ['ui/useEscuta.ts', 'ui/usePlayer.ts', 'ui/useRetorno.ts']
    expect(arquivos.filter((f) => texto(f).includes('mic.listen(') && !PODE.includes(f))).toEqual([])
  })
  it('regra de música não conhece React, navegador nem Zustand', () => {
    // cifraclub.ts escreve o código de um favorito, que roda no site do Cifra Club e não aqui.
    const PROIBIDO = /from '(react|zustand|three)|\b(document|localStorage|navigator|indexedDB)\./
    expect(arquivos.filter((f) => camada(f) === 'music' && f !== 'music/cifraclub.ts' && PROIBIDO.test(texto(f)))).toEqual([])
  })
})
