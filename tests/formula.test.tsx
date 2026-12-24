// @vitest-environment happy-dom
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { cardsOf, rng, THEORY } from '../src/data/theory'
import { Formula, mathml, Paragraph, MathText } from '../src/ui/theory/Formula'

const html = (tex: string) => renderToStaticMarkup(<Formula tex={tex} />)

describe('math in the lessons', () => {
  it('fraction, exponent and root turn into the right notation', () => {
    expect(html(String.raw`2^{\frac{n}{12}}`)).toContain('<msup><mn>2</mn><mrow><mfrac><mrow><mi>n</mi></mrow><mrow><mn>12</mn></mrow></mfrac></mrow></msup>')
    // In a MathML root the index comes after the number.
    expect(html(String.raw`\sqrt[12]{2}`)).toContain('<mroot><mrow><mn>2</mn></mrow><mrow><mn>12</mn></mrow></mroot>')
    // Each language writes numbers its own way: the English one, and then the Portuguese one.
    expect(html(String.raw`1.0595 \approx 1,046.5`)).toContain('<mn>1.0595</mn><mo>≈</mo><mn>1,046.5</mn>')
    expect(html(String.raw`1,0595 \approx 1.046,5`)).toContain('<mn>1,0595</mn><mo>≈</mo><mn>1.046,5</mn>')
    expect(html('60\u202f000 - 5')).toContain('<mn>60\u202f000</mn><mo>−</mo><mn>5</mn>')
  })
  it('a broken formula is an error, not garbled text on screen', () => {
    for (const bad of [String.raw`\frac{1`, String.raw`\nothing`, '2^']) expect(() => mathml(bad), bad).toThrow()
  })
  it('all the math in every lesson is readable, with no dollar sign or backslash left over', () => {
    let formulas = 0
    const check = (t: string, where: string, blockChord: boolean) => {
      const out = renderToStaticMarkup(blockChord ? <Paragraph>{t}</Paragraph> : <MathText>{t}</MathText>)
      expect(out.replace(/<[^>]+>/g, ''), where).not.toMatch(/[$\\^{}]|undefined|NaN/)
      formulas += out.split('<math').length - 1
    }
    for (const l of THEORY) {
      cardsOf(l).forEach((c) => c.text.forEach((t) => check(t, `${l.id}: ${t}`, true)))
      for (const [k, act] of Object.entries(l.questions)) for (let n = 0; n < 25; n++) {
        const q = act(rng(n * 77 + 5))
        check(q.explain, `${l.id}#${k}: ${q.explain}`, false)
        // The question also goes into the history: it stays plain text.
        expect(q.question, k).not.toMatch(/[$\\]/)
      }
    }
    expect(formulas).toBeGreaterThan(200)
  })
})
