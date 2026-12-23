import { Formula } from './Formula'
import { useRef, useState } from 'react'
import { ouvido, soa, tocador, type Roteiro } from '../../audio/teoria-sons'
import { frequency, FLATS, mod12, SHARPS } from '../../music/escalas'
import { Lona, traca } from './Lona'
import { Escolhas, Tocar, useTrecho, type DemoProps } from './partes'
import { alterna, timbre, tocaFaixa, tocaNota, useMovimento, useTocando } from './toque'

const numero = (n: number, casas = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas })
const agora = () => performance.now() / 1000

/** Mexa no número de semitons e veja a frequência e a onda mudarem. */
export function Onda({ id, trechos }: DemoProps<unknown>) {
  const [n, setN] = useState(0)
  const mexe = useMovimento()
  const ate = useRef(0)
  const { toque } = useTrecho(id, trechos)
  // Tocando um trecho, a conta acompanha a nota da vez.
  const v = toque?.notas.length ? toque.notas[toque.notas.length - 1] - 69 : n
  const f = frequency(v)
  const muda = (v: number) => {
    tocador.parar()
    setN(v)
    ate.current = agora() + 1.6
    tocaNota(69 + v, { dur: 0.7 })
  }
  const notas = toque?.notas.length ? toque.notas : [69 + n]
  return (
    <div className="wave">
      <Lona className="onda" rotulo={`Onda de ${Math.round(f)} hertz sobre a de 440`} acorda={`${n}-${toque?.i}`} desenha={({ g, w, h, t, cor }) => {
        const vivo = mexe && (!!toque || t < ate.current)
        const corre = vivo ? t * 0.9 : 0
        g.lineWidth = 2
        g.strokeStyle = cor('giz')
        g.globalAlpha = 0.45
        traca(g, w, h / 2, h * 0.36, (x) => Math.sin((x * 4 - corre) * Math.PI * 2))
        g.globalAlpha = 1
        g.lineWidth = 4
        notas.forEach((m, i) => {
          g.strokeStyle = cor(i ? 'roxo' : 'enxofre')
          traca(g, w, h / 2, h * 0.36, (x) => Math.sin((x * 4 * 2 ** ((m - 69) / 12) - corre) * Math.PI * 2))
        })
        return vivo
      }} />
      <p><strong><Formula tex={String.raw`440 \times 2^{\frac{${v}}{12}} = \dest{${numero(f)}}\,\text{ Hz}`} />, {FLATS[mod12(9 + v)]}</strong></p>
      <label>Semitons acima do Lá 440: {n}<input type="range" min={-12} max={12} value={n} onChange={(e) => muda(+e.target.value)} /></label>
      <Escolhas label="Atalhos" nomes={['Metade: 220', 'Lá 440', 'Dobro: 880']} atual={[-12, 0, 12].indexOf(n)} onEscolhe={(i) => muda([-12, 0, 12][i])} />
    </div>
  )
}

const LA = 57
/** Treze barras do Lá 220 ao Lá 440: cada uma é a anterior vezes o mesmo número. */
export function Degraus({ id }: DemoProps<unknown>) {
  const meu = `${id}:degraus`
  const toque = useTocando(meu)
  const [k, setK] = useState(0)
  const n = toque && toque.i >= 0 ? toque.i : k
  return (
    <div className="degraus-demo">
      <div className="degraus" role="group" aria-label="Doze passos de Lá 220 a Lá 440">
        <span className="degraus-dobro">o dobro</span>
        {Array.from({ length: 13 }, (_, i) => (
          <button key={i} type="button" className={i === n ? 'on' : i < n ? 'foi' : ''} aria-label={`${SHARPS[mod12(9 + i)]}, ${numero(220 * 2 ** (i / 12))} hertz`} onClick={() => { tocador.parar(); setK(i); tocaNota(LA + i) }}>
            <i style={{ height: `${50 * 2 ** (i / 12)}%`, animationDelay: `${i * 40}ms` }} /><span>{SHARPS[mod12(9 + i)]}</span>
          </button>
        ))}
      </div>
      <p className="leitura" aria-live="off"><strong><Formula tex={String.raw`220 \times 1,0595^{${n}} = \dest{${numero(220 * 2 ** (n / 12))}}\,\text{ Hz}`} /></strong><span>{n === 12 ? 'Doze passos depois, exatamente o dobro.' : n === 0 ? 'O ponto de partida.' : `Vezes ${numero(2 ** (n / 12), 3)} desde o começo.`}</span></p>
      <Tocar id={meu} faz={() => { setK(12); tocaFaixa(meu, { nome: '', clip: Array.from({ length: 13 }, (_, i) => [LA + i]), passo: 0.26 }) }}>Subir os doze</Tocar>
    </div>
  )
}

const PARES = [
  { nome: 'Oitava', n: 12, conta: '2 para 1', fala: 'Encaixa em toda volta: soa como uma nota só.' },
  { nome: 'Quinta', n: 7, conta: 'quase 3 para 2', fala: 'Encaixa a cada duas voltas da grave. Firme.' },
  { nome: 'Terça maior', n: 4, conta: 'quase 5 para 4', fala: 'Encaixa a cada quatro voltas. Doce, menos firme.' },
  { nome: 'Trítono', n: 6, conta: 'raiz de 2 para 1', fala: 'Os picos nunca se acertam. É o que incomoda.' },
  { nome: 'Segunda menor', n: 1, conta: '1,06 para 1', fala: 'Quase iguais: uma atropela a outra e o som treme.' },
]
const VOLTAS = 8
/** As duas ondas na mesma régua. A luz acende onde as duas recomeçam juntas. */
export function Encaixe({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(1)
  const mexe = useMovimento()
  const meu = `${id}:encaixe`
  const on = useTocando(meu) !== null
  const p = PARES[k]
  const razao = 2 ** (p.n / 12)
  const ouve = (i: number): Roteiro => {
    const voz = timbre.atual
    const par = [45, 45 + PARES[i].n]
    return { id: meu, dura: 3, marcos: [{ em: 0, notas: par }], sons: [{ em: 0, toca: (at, corte) => soa(par, voz, at, corte(voz), { dur: 2.6, junto: true }) }] }
  }
  return (
    <div className="encaixe">
      <Escolhas label="Par de notas" nomes={PARES.map((x) => x.nome)} atual={k} onEscolhe={(i) => { setK(i); tocador.tocar(ouve(i)) }} />
      <Lona rotulo={`${p.nome}: ${p.conta}. ${p.fala}`} acorda={`${k}-${on}`} desenha={({ g, w, h, t, cor }) => {
        const anda = on && mexe ? Math.max(0, tocador.posicao() ?? 0) * 0.7 : 0
        const [m1, m2, a] = [h * 0.27, h * 0.78, h * 0.2]
        // Pontos em que a aguda também fechou uma volta inteira.
        for (let v = 0; v < VOLTAS + 4; v++) {
          const x = ((v - anda) / VOLTAS) * w
          const sobra = Math.abs(v * razao - Math.round(v * razao))
          if (x < 0 || x > w || sobra > 0.045) continue
          g.fillStyle = cor('verde')
          g.globalAlpha = 0.28
          g.fillRect(x - 5, 0, 10, h)
          g.globalAlpha = 1
          g.beginPath()
          g.arc(x, m1, 7, 0, 7)
          g.fill()
        }
        const [f1, f2] = [(x: number) => Math.sin((x * VOLTAS + anda) * Math.PI * 2), (x: number) => Math.sin((x * VOLTAS + anda) * razao * Math.PI * 2)]
        g.lineWidth = 3.5
        g.strokeStyle = cor('roxo')
        traca(g, w, m1, a, f1)
        g.strokeStyle = cor('enxofre')
        traca(g, w, m1, a, f2)
        g.strokeStyle = cor('osso')
        g.lineWidth = 3
        const treme = on && mexe ? 1 + Math.sin(t * 40) * 0.03 : 1
        traca(g, w, m2, a * 0.5 * treme, (x) => f1(x) + f2(x))
        return on && mexe
      }} />
      <ul className="legenda"><li className="roxo">Grave</li><li className="enxofre">Aguda</li><li className="osso">As duas somadas</li><li className="verde">Recomeçam juntas</li></ul>
      <p className="leitura"><strong>{p.nome}: {p.conta}</strong><span>{p.fala}</span></p>
      <Tocar id={meu} faz={() => alterna(meu, () => ouve(k))}>Ouvir as duas juntas</Tocar>
    </div>
  )
}

const DUPLAS = [
  { nome: 'Quinta', notas: [57, 64], fala: 'Nasce um som em 110 Hz: o mesmo Lá, uma oitava abaixo.' },
  { nome: 'Terça maior', notas: [57, 61], fala: 'Nasce um som perto de 57 Hz, que não combina com o acorde e embola.' },
]
const TETO = 760
/** O espectro que sai do amplificador, ao vivo. */
export function Distorcao({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(0)
  const [suja, setSuja] = useState(true)
  const mexe = useMovimento()
  const dados = useRef<Uint8Array<ArrayBuffer>>(null)
  const meu = `${id}:distorcao`
  const on = useTocando(meu) !== null
  const { notas, fala } = DUPLAS[k]
  const [f1, f2] = notas.map((m) => 440 * 2 ** ((m - 69) / 12))
  const dif = f2 - f1
  const ouve = (i: number, s: boolean) => {
    const voz = s ? 'metal' : 'limpo'
    tocador.tocar({ id: meu, dura: 3.4, marcos: [{ em: 0, notas: DUPLAS[i].notas }], sons: [0, 1.6].map((em) => ({ em, toca: (at, corte) => soa(DUPLAS[i].notas, voz, at, corte(voz), { dur: 1.5, vel: 0.95, junto: true }) })) })
  }
  return (
    <div className="encaixe">
      <div className="row centro">
        <Escolhas label="Notas" nomes={DUPLAS.map((x) => x.nome)} atual={k} onEscolhe={(i) => { setK(i); ouve(i, suja) }} />
        <Escolhas label="Som" nomes={['Limpo', 'Distorção']} atual={+suja} onEscolhe={(i) => { setSuja(!!i); ouve(k, !!i) }} />
      </div>
      <Lona rotulo={`Frequências de ${Math.round(f1)} e ${Math.round(f2)} hertz${suja ? `, mais ${Math.round(dif)} criada pela distorção` : ''}`} acorda={`${k}-${suja}-${on}`} desenha={({ g, w, h, cor }) => {
        const x = (f: number) => (f / TETO) * w
        const chao = h - 34
        const a = ouvido()
        g.fillStyle = cor('jeans-3')
        g.fillRect(0, chao, w, 2)
        if (on && a && mexe) {
          const d = (dados.current ??= new Uint8Array(a.frequencyBinCount))
          a.getByteFrequencyData(d)
          const passo = a.context.sampleRate / a.fftSize
          const n = Math.floor(TETO / passo)
          for (let i = 3; i < n; i++) {
            const v = Math.max(0, d[i] / 255 - 0.45) / 0.55
            g.fillStyle = Math.abs(i * passo - dif) < 9 ? cor('sangue') : cor('enxofre')
            g.fillRect(x(i * passo), chao - v * (chao - 40), Math.max(2, x(passo) - 1), v * (chao - 40))
          }
        } else {
          for (const [f, c, v] of [[f1, 'enxofre', 0.7], [f2, 'enxofre', 0.7], ...(suja ? [[dif, 'sangue', 0.5]] : [])] as [number, string, number][]) {
            g.fillStyle = cor(c)
            g.fillRect(x(f) - 5, chao - v * (chao - 40), 10, v * (chao - 40))
          }
        }
        g.font = `700 ${w < 420 ? 12 : 15}px ${getComputedStyle(g.canvas).fontFamily}`
        g.textAlign = 'center'
        for (const [f, c] of [[f1, 'osso'], [f2, 'osso'], ...(suja ? [[dif, 'sangue']] : [])] as [number, string][]) {
          g.fillStyle = cor(c)
          // Terça e tônica ficam perto: o rótulo da aguda vai um pouco para o lado.
          g.fillText(`${Math.round(f)} Hz`, x(f) + (f === f2 && f2 - f1 < 80 ? 18 : f === f1 && f2 - f1 < 80 ? -18 : 0), h - 12)
        }
        return on && mexe
      }} />
      <p className="leitura"><strong><Formula tex={String.raw`${Math.round(f2)} - ${Math.round(f1)} = \dest{${Math.round(dif)}}\,\text{ Hz}`} /></strong><span>{suja ? fala : 'Limpo, só aparecem as duas notas e os harmônicos delas. Agora ligue a distorção.'}</span></p>
      <Tocar id={meu} faz={() => (on ? tocador.parar() : ouve(k, suja))}>Ouvir</Tocar>
    </div>
  )
}
