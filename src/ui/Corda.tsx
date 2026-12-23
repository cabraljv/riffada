import { Formula } from './teoria/Formula'
import { useRef, useState } from 'react'
import { mod12, SHARPS } from '../music/escalas'
import { Lona, traca } from './teoria/Lona'
import { Tocar } from './teoria/partes'
import { tocaFaixa, tocaNota, useMovimento, useTocando } from './teoria/toque'

const BASE = 110
const LA = 45
const altura = (k: number) => LA + 12 * Math.log2(k)

/** Uma corda presa nas pontas, vibrando em pedaços iguais. Cada divisão é um harmônico. */
export function Corda({ id }: { id: string }) {
  const [escolhido, setK] = useState(1)
  const meu = `${id}:corda`
  const toque = useTocando(meu)
  const mexe = useMovimento()
  const bateu = useRef(-9)
  const k = toque && toque.i >= 0 ? toque.i + 1 : escolhido
  const antes = useRef(k)
  if (antes.current !== k) {
    antes.current = k
    bateu.current = performance.now() / 1000
  }
  const puxa = (n: number) => {
    setK(n)
    bateu.current = performance.now() / 1000
    tocaNota(altura(n), { dur: 1.6 })
  }
  return (
    <div className="wave">
      <Lona className="corda-viva" rotulo={`Corda vibrando em ${k} ${k === 1 ? 'pedaço' : 'pedaços'}`} acorda={`${k}-${escolhido}-${toque?.i}`} desenha={({ g, w, h, t, cor }) => {
        const idade = t - bateu.current
        const vivo = mexe && idade < 2.2
        // Parada, mostra o contorno do movimento; tocada, balança dentro dele e vai morrendo.
        const forca = vivo ? Math.exp(-idade * 1.3) : 0
        const [x0, l, m, a] = [14, w - 28, h / 2, (h * 0.4) / Math.sqrt(k)]
        const f = (x: number) => Math.sin(x * Math.PI * k)
        g.lineWidth = 2
        g.strokeStyle = cor('giz')
        g.globalAlpha = 0.4
        traca(g, l, m, a, f, x0)
        traca(g, l, m, -a, f, x0)
        g.globalAlpha = 1
        g.lineWidth = 5
        g.strokeStyle = cor('enxofre')
        traca(g, l, m, vivo ? a * forca * Math.cos(idade * 55) : a, f, x0)
        for (let i = 0; i <= k; i++) {
          g.fillStyle = i === 0 || i === k ? cor('osso') : cor('sangue')
          g.beginPath()
          g.arc(x0 + (i * l) / k, m, i === 0 || i === k ? 9 : 6, 0, 7)
          g.fill()
        }
        return vivo
      }} />
      <p><strong><Formula tex={String.raw`${BASE} \times ${k} = \dest{${BASE * k}}\,\text{ Hz}`} />, {SHARPS[mod12(Math.round(altura(k)))]}</strong></p>
      <div className="harmonics" role="group" aria-label="Harmônicos">
        {[1, 2, 3, 4, 5, 6].map((n) => <button key={n} type="button" className="pill" aria-pressed={n === k} aria-label={`${n}º harmônico`} onClick={() => puxa(n)}>{n}º</button>)}
      </div>
      <p className="muted">Nos pontos vermelhos a corda não se mexe. Na guitarra, encoste de leve no primeiro deles e esse harmônico aparece sozinho.</p>
      <Tocar id={meu} faz={() => { setK(6); tocaFaixa(meu, { nome: '', clip: [1, 2, 3, 4, 5, 6].map((n) => [altura(n)]), passo: 0.7 }) }}>Subir do 1º ao 6º</Tocar>
    </div>
  )
}
