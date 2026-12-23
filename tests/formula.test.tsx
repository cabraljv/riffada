// @vitest-environment happy-dom
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { rng, THEORY } from '../src/data/theory'
import { Formula, mathml, Paragraph, MathText } from '../src/ui/theory/Formula'

const html = (tex: string) => renderToStaticMarkup(<Formula tex={tex} />)

describe('contas das lições', () => {
  it('fração, expoente e raiz viram a notação certa', () => {
    expect(html(String.raw`2^{\frac{n}{12}}`)).toContain('<msup><mn>2</mn><mrow><mfrac><mrow><mi>n</mi></mrow><mrow><mn>12</mn></mrow></mfrac></mrow></msup>')
    // Na raiz do MathML o índice vem depois do número.
    expect(html(String.raw`\sqrt[12]{2}`)).toContain('<mroot><mrow><mn>2</mn></mrow><mrow><mn>12</mn></mrow></mroot>')
    expect(html(String.raw`1,0595 \approx 1.046,5`)).toContain('<mn>1,0595</mn><mo>≈</mo><mn>1.046,5</mn>')
    expect(html('60\u202f000 - 5')).toContain('<mn>60\u202f000</mn><mo>−</mo><mn>5</mn>')
  })
  it('fórmula quebrada é erro, não texto torto na tela', () => {
    for (const bad of [String.raw`\frac{1`, String.raw`\nada`, '2^']) expect(() => mathml(bad), bad).toThrow()
  })
  it('toda conta de toda lição é legível, sem cifrão nem barra sobrando', () => {
    let formulas = 0
    const check = (t: string, where: string, blockChord: boolean) => {
      const out = renderToStaticMarkup(blockChord ? <Paragraph>{t}</Paragraph> : <MathText>{t}</MathText>)
      expect(out.replace(/<[^>]+>/g, ''), where).not.toMatch(/[$\\^{}]|undefined|NaN/)
      formulas += out.split('<math').length - 1
    }
    for (const l of THEORY) {
      l.cards.forEach((c) => c.text.forEach((t) => check(t, `${l.id}: ${t}`, true)))
      for (const [k, act] of Object.entries(l.questions)) for (let n = 0; n < 25; n++) {
        const q = act(rng(n * 77 + 5))
        check(q.explain, `${l.id}#${k}: ${q.explain}`, false)
        // A pergunta também vai para o histórico: fica em texto puro.
        expect(q.question, k).not.toMatch(/[$\\]/)
      }
    }
    expect(formulas).toBeGreaterThan(200)
  })
})
