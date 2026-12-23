import { useRef } from 'react'
import { bateria, soa, tocador, type Roteiro, type Som } from '../audio/teoria-sons'
import { engine } from '../audio/engine'
import type { Demo, Pulso } from '../data/teoria'
import { Tocar } from './teoria/partes'
import { alterna, useQuadros, useToque } from './teoria/toque'

const BATIDA = 0.5
const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const passoDe = (l: Pulso) => (l.tempos * BATIDA) / soma(l.grupos)
const fortes = (l: Pulso) => l.grupos.flatMap((g) => Array.from({ length: g }, (_, k) => k === 0))
type D = Extract<Demo, { t: 'pulsos' }>

/** O acento é um power chord aberto e o resto é palheta abafada: riff de verdade, não bipe. */
const riff = (l: Pulso): Som[] => fortes(l).map((forte, n) => ({
  em: n * passoDe(l),
  toca: (at, corte) => soa(forte ? [40, 47, 52] : [40], 'metal', at, corte('metal'), { dur: passoDe(l) * 0.85, vel: forte ? 0.85 : 0.6, abafa: !forte }),
}))
const tambor = (l: Pulso): Som[] => fortes(l).map((forte, n) => ({ em: n * passoDe(l), toca: (at) => engine.drum('valsa', forte ? 0 : 4, at) }))
function pe(l: Pulso, cada: number | 'grupo'): Som[] {
  if (cada !== 'grupo') return Array.from({ length: l.tempos / cada }, (_, i) => ({ em: i * cada * BATIDA, toca: (at) => engine.drum('valsa', 0, at) }))
  return tambor(l).filter((_, n) => fortes(l)[n])
}

/** Linhas de notas iguais com o acento em destaque. A largura é a duração, então dá para comparar uma com a outra. */
export function Pulsos({ d, id }: { d: D; id: string }) {
  const { linhas } = d
  const toque = useToque()
  const lista = useRef<HTMLUListElement>(null)
  const maior = Math.max(...linhas.map((l) => l.tempos))
  const eu = (i: number) => `${id}:pulsos:${i}`
  const junto = `${id}:pulsos:junto`
  const roda = (i: number): Roteiro => {
    const l = linhas[i]
    const dura = l.tempos * BATIDA
    // Uma volta do compasso de quatro na bateria só serve quando a linha tem quatro tempos.
    const base = d.bateria && l.tempos % 4 === 0 ? bateria(d.bateria, dura, BATIDA) : pe(l, d.pe ?? 'grupo')
    return { id: eu(i), dura, gira: true, marcos: [], sons: [...riff(l), ...base] }
  }
  const ativa = (i: number) => toque?.id === eu(i) || toque?.id === junto
  useQuadros(linhas.some((_, i) => ativa(i)), () => {
    const p = tocador.posicao()
    if (p === null) return
    linhas.forEach((l, i) => {
      const linha = lista.current?.children[i]?.querySelector<HTMLElement>('.pulse-row')
      if (!linha) return
      const n = ativa(i) && p >= 0 ? Math.floor(p / passoDe(l)) % soma(l.grupos) : -1
      if (linha.dataset.n === String(n)) return
      linha.querySelector('[data-agora]')?.removeAttribute('data-agora')
      linha.dataset.n = String(n)
      linha.children[n]?.setAttribute('data-agora', '')
    })
  })
  return (
    <>
      <ul className="pulses" ref={lista}>
        {linhas.map((l, i) => (
          <li key={l.nome} className={ativa(i) ? 'on' : ''}>
            <Tocar id={eu(i)} faz={() => alterna(eu(i), () => roda(i))}>{l.nome}</Tocar>
            {/* Ao parar, a linha nasce de novo e o que o relógio acendeu some junto. */}
            <div key={String(ativa(i))} className="pulse-row" style={{ width: `${(l.tempos / maior) * 100}%` }} role="img" aria-label={`Grupos de ${l.grupos.join(', ')}`}>
              {fortes(l).map((forte, n) => <i key={n} className={forte ? 'strong' : ''} />)}
            </div>
            <div className="pulse-soma" style={{ width: `${(l.tempos / maior) * 100}%` }} aria-hidden>{l.grupos.map((g, k) => <span key={k} style={{ flexGrow: g }}>{g}</span>)}</div>
          </li>
        ))}
      </ul>
      {d.junto && <Tocar id={junto} fraco={false} faz={() => alterna(junto, () => ({ id: junto, dura: linhas[0].tempos * BATIDA, gira: true, marcos: [], sons: [...riff(linhas[0]), ...linhas.slice(1).flatMap(tambor)] }))}>{d.junto}</Tocar>}
    </>
  )
}
