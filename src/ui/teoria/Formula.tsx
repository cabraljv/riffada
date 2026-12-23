import { createElement, type ReactNode } from 'react'

/** Só o LaTeX que as lições usam. Vira MathML, que o navegador já sabe desenhar e ler em voz alta: nada para baixar. */
const SINAIS: Record<string, string> = { times: '×', div: '÷', approx: '≈', Rightarrow: '⇒', ne: '≠' }
const el = (tag: string, props: Record<string, unknown> | null, ...filhos: ReactNode[]) => createElement(tag, props, ...filhos)

export function mathml(tex: string): ReactNode[] {
  // Vírgula só entra no número quando separa decimais; o espaço fino separa milhares.
  const partes = tex.match(/\\text\{[^}]*\}|\\[a-zA-Z]+|\\[,;]|\d+(?:[.,\u202f]\d+)*|[a-zA-Z]|[^\s]/g) ?? []
  let i = 0
  const grupo = (): ReactNode => {
    if (partes[i] !== '{') return atomo()
    i++
    const dentro = serie('}')
    i++
    return el('mrow', null, ...dentro)
  }
  const atomo = (): ReactNode => {
    const p = partes[i++]
    if (p === undefined) throw new Error(`fórmula incompleta: ${tex}`)
    if (p.startsWith('\\text{')) return el('mtext', null, p.slice(6, -1).replace(/^ | $/g, '\u00a0'))
    if (p === '\\,' || p === '\\;') return el('mspace', { width: p === '\\,' ? '0.17em' : '0.3em' })
    if (p === '\\quad') return el('mspace', { width: '1em' })
    if (p === '\\frac') return el('mfrac', null, grupo(), grupo())
    // O resultado da conta, na cor de destaque.
    if (p === '\\dest') return el('mrow', { className: 'dest' }, grupo())
    if (p === '\\sqrt') {
      if (partes[i] !== '[') return el('msqrt', null, grupo())
      i++
      const indice = el('mrow', null, ...serie(']'))
      i++
      return el('mroot', null, grupo(), indice)
    }
    if (p[0] === '\\') {
      const sinal = SINAIS[p.slice(1)]
      if (!sinal) throw new Error(`não conheço ${p} em: ${tex}`)
      return el('mo', null, sinal)
    }
    if (/^\d/.test(p)) return el('mn', null, p)
    if (/^[a-zA-Z]$/.test(p)) return el('mi', null, p)
    return el('mo', null, p === '-' ? '−' : p)
  }
  const serie = (fim?: string): ReactNode[] => {
    const out: ReactNode[] = []
    while (i < partes.length && partes[i] !== fim) {
      let a = atomo()
      if (partes[i] === '^') {
        i++
        a = el('msup', null, a, grupo())
      } else if (partes[i] === '_') {
        i++
        a = el('msub', null, a, grupo())
      }
      out.push(a)
    }
    if (fim && partes[i] !== fim) throw new Error(`faltou ${fim} em: ${tex}`)
    return out
  }
  return serie()
}

export const Formula = ({ tex, bloco = false }: { tex: string; bloco?: boolean }) => el('math', bloco ? { display: 'block' } : null, el('mrow', null, ...mathml(tex)))

/** Texto com contas no meio: `$…$`. */
export const Texto = ({ children }: { children: string }) => <>{children.split(/\$([^$]+)\$/).map((p, i) => (i % 2 ? <Formula key={i} tex={p} /> : p))}</>

/** Parágrafo de cartão. Começando com `$$…$$`, a conta ganha destaque e o resto vira a legenda dela. `\\\\` quebra a linha. */
export function Paragrafo({ children }: { children: string }) {
  const m = /^\$\$([^$]+)\$\$\s*(.*)$/s.exec(children)
  if (!m) return <p><Texto>{children}</Texto></p>
  const linhas = m[1].split('\\\\')
  // Conta comprida encolhe para caber inteira na coluna.
  return <figure className={`equacao ${linhas.some((l) => l.length > 36 && !l.includes('\\')) || /(\+.*){5}/.test(m[1]) ? 'longa' : ''}`}>{linhas.map((l) => <Formula key={l} tex={l} bloco />)}{m[2] && <figcaption><Texto>{m[2]}</Texto></figcaption>}</figure>
}
