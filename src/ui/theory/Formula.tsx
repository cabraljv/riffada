import { createElement, type ReactNode } from 'react'

/** Só o LaTeX que as lições usam. Vira MathML, que o navegador já sabe desenhar e ler em voz alta: nada para baixar. */
const SYMBOLS: Record<string, string> = { times: '×', div: '÷', approx: '≈', Rightarrow: '⇒', ne: '≠' }
const el = (tag: string, props: Record<string, unknown> | null, ...children: ReactNode[]) => createElement(tag, props, ...children)

export function mathml(tex: string): ReactNode[] {
  // Vírgula só entra no número quando separa decimais; o espaço fino separa milhares.
  const parts = tex.match(/\\text\{[^}]*\}|\\[a-zA-Z]+|\\[,;]|\d+(?:[.,\u202f]\d+)*|[a-zA-Z]|[^\s]/g) ?? []
  let i = 0
  const group = (): ReactNode => {
    if (parts[i] !== '{') return atom()
    i++
    const signedIn = series('}')
    i++
    return el('mrow', null, ...signedIn)
  }
  const atom = (): ReactNode => {
    const p = parts[i++]
    if (p === undefined) throw new Error(`fórmula incompleta: ${tex}`)
    if (p.startsWith('\\text{')) return el('mtext', null, p.slice(6, -1).replace(/^ | $/g, '\u00a0'))
    if (p === '\\,' || p === '\\;') return el('mspace', { width: p === '\\,' ? '0.17em' : '0.3em' })
    if (p === '\\quad') return el('mspace', { width: '1em' })
    if (p === '\\frac') return el('mfrac', null, group(), group())
    // O resultado da conta, na cor de destaque.
    if (p === '\\dest') return el('mrow', { className: 'dest' }, group())
    if (p === '\\sqrt') {
      if (parts[i] !== '[') return el('msqrt', null, group())
      i++
      const index = el('mrow', null, ...series(']'))
      i++
      return el('mroot', null, group(), index)
    }
    if (p[0] === '\\') {
      const sign = SYMBOLS[p.slice(1)]
      if (!sign) throw new Error(`não conheço ${p} em: ${tex}`)
      return el('mo', null, sign)
    }
    if (/^\d/.test(p)) return el('mn', null, p)
    if (/^[a-zA-Z]$/.test(p)) return el('mi', null, p)
    return el('mo', null, p === '-' ? '−' : p)
  }
  const series = (stop?: string): ReactNode[] => {
    const out: ReactNode[] = []
    while (i < parts.length && parts[i] !== stop) {
      let a = atom()
      if (parts[i] === '^') {
        i++
        a = el('msup', null, a, group())
      } else if (parts[i] === '_') {
        i++
        a = el('msub', null, a, group())
      }
      out.push(a)
    }
    if (stop && parts[i] !== stop) throw new Error(`faltou ${stop} em: ${tex}`)
    return out
  }
  return series()
}

export const Formula = ({ tex, blockChord = false }: { tex: string; blockChord?: boolean }) => el('math', blockChord ? { display: 'block' } : null, el('mrow', null, ...mathml(tex)))

/** Texto com contas no meio: `$…$`. */
export const MathText = ({ children }: { children: string }) => <>{children.split(/\$([^$]+)\$/).map((p, i) => (i % 2 ? <Formula key={i} tex={p} /> : p))}</>

/** Parágrafo de cartão. Começando com `$$…$$`, a conta ganha destaque e o resto vira a legenda dela. `\\\\` quebra a linha. */
export function Paragraph({ children }: { children: string }) {
  const m = /^\$\$([^$]+)\$\$\s*(.*)$/s.exec(children)
  if (!m) return <p><MathText>{children}</MathText></p>
  const lines = m[1].split('\\\\')
  // Conta comprida encolhe para caber inteira na coluna.
  return <figure className={`equation ${lines.some((l) => l.length > 36 && !l.includes('\\')) || /(\+.*){5}/.test(m[1]) ? 'long' : ''}`}>{lines.map((l) => <Formula key={l} tex={l} blockChord />)}{m[2] && <figcaption><MathText>{m[2]}</MathText></figcaption>}</figure>
}
