import { createElement, type ReactNode } from 'react'

/** Only the LaTeX the lessons use. It becomes MathML, which the browser already knows how to draw and read aloud: nothing to download. */
const SYMBOLS: Record<string, string> = { times: '×', div: '÷', approx: '≈', Rightarrow: '⇒', ne: '≠' }
const el = (tag: string, props: Record<string, unknown> | null, ...children: ReactNode[]) => createElement(tag, props, ...children)

export function mathml(tex: string): ReactNode[] {
  // A comma or a point only joins the number when it sits between digits; so does the thin space that separates thousands.
  const parts = tex.match(/\\text\{[^}]*\}|\\[a-zA-Z]+|\\[,;]|\d+(?:[.,\u202f]\d+)*|[a-zA-Z]|[^\s]/g) ?? []
  let i = 0
  const group = (): ReactNode => {
    if (parts[i] !== '{') return atom()
    i++
    const inside = series('}')
    i++
    return el('mrow', null, ...inside)
  }
  const atom = (): ReactNode => {
    const p = parts[i++]
    if (p === undefined) throw new Error(`incomplete formula: ${tex}`)
    if (p.startsWith('\\text{')) return el('mtext', null, p.slice(6, -1).replace(/^ | $/g, '\u00a0'))
    if (p === '\\,' || p === '\\;') return el('mspace', { width: p === '\\,' ? '0.17em' : '0.3em' })
    if (p === '\\quad') return el('mspace', { width: '1em' })
    if (p === '\\frac') return el('mfrac', null, group(), group())
    // The result, in the highlight color.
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
      if (!sign) throw new Error(`unknown ${p} in: ${tex}`)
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
    if (stop && parts[i] !== stop) throw new Error(`missing ${stop} in: ${tex}`)
    return out
  }
  return series()
}

export const Formula = ({ tex, block = false }: { tex: string; block?: boolean }) => el('math', block ? { display: 'block' } : null, el('mrow', null, ...mathml(tex)))

/** Text with math in the middle: `$…$`. */
export const MathText = ({ children }: { children: string }) => <>{children.split(/\$([^$]+)\$/).map((p, i) => (i % 2 ? <Formula key={i} tex={p} /> : p))}</>

/** A paragraph of a card. When it starts with `$$…$$`, the math stands out and the rest becomes its caption. `\\\\` breaks the line. */
export function Paragraph({ children }: { children: string }) {
  const m = /^\$\$([^$]+)\$\$\s*(.*)$/s.exec(children)
  if (!m) return <p><MathText>{children}</MathText></p>
  const lines = m[1].split('\\\\')
  // Long math shrinks to fit whole in the column.
  return <figure className={`equation ${lines.some((l) => l.length > 36 && !l.includes('\\')) || /(\+.*){5}/.test(m[1]) ? 'long' : ''}`}>{lines.map((l) => <Formula key={l} tex={l} block />)}{m[2] && <figcaption><MathText>{m[2]}</MathText></figcaption>}</figure>
}
