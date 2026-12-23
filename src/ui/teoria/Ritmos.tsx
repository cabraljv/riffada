import { Formula } from './Formula'
import { useEffect, useRef, useState } from 'react'
import { engine } from '../../audio/engine'
import { Metronome } from '../../audio/metronome'
import { bateria, palma, soa, tocador, type Roteiro, type Som } from '../../audio/teoria-sons'
import { FIGURAS } from '../../data/teoria'
import { frac } from '../../data/teoria/ajuda'
import { Figura } from '../Figura'
import { Glyph } from '../Glyph'
import { Escolhas, Tocar, type DemoProps } from './partes'
import { alterna, useAgulha, useMovimento, useTocando, useToque } from './toque'

const TEMPO = 0.6
const clique = (n: number, dur = TEMPO, compasso = 4): Som[] => Array.from({ length: n }, (_, i) => ({ em: i * dur, toca: (at) => engine.click(at, i % compasso === 0) }))

/** Um compasso por linha, cortado cada vez no meio. Tocar uma linha mostra quantas cabem. */
export function Figuras({ id }: DemoProps<unknown>) {
  const toque = useToque()
  const agulha = useAgulhaDe(FIGURAS.map((_, i) => `${id}:figura:${i}`), 4 * TEMPO)
  return (
    <ul className="fatias">
      {FIGURAS.map((f, k) => {
        const meu = `${id}:figura:${k}`
        const on = toque?.id === meu
        const n = 4 / f.tempos
        const faz = (): Roteiro => ({
          id: meu, gira: true, dura: 4 * TEMPO, marcos: Array.from({ length: n }, (_, i) => ({ em: i * f.tempos * TEMPO, notas: [] })),
          sons: [...clique(4), ...Array.from({ length: n }, (_, i): Som => ({ em: i * f.tempos * TEMPO, toca: (at, corte) => soa([i ? 52 : 57], 'crunch', at, corte('crunch'), { dur: f.tempos * TEMPO * 0.9, vel: 0.7 }) }))],
        })
        return (
          <li key={f.nome} className={on ? 'on' : ''}>
            <button type="button" onClick={() => alterna(meu, faz)} aria-pressed={on} aria-label={`Ouvir ${f.nome}, ${frac(f.tempos)} ${f.tempos > 1 ? 'tempos' : 'tempo'}`}>
              <Figura tempos={f.tempos} size={46} /><span><strong>{f.nome}</strong><small>{frac(f.tempos)} {f.tempos > 1 ? 'tempos' : 'tempo'}</small></span><Glyph name={on ? 'parar' : 'tocar'} size={18} />
            </button>
            <div className="fatia-linha" aria-hidden>
              {Array.from({ length: n }, (_, i) => <i key={i} className={on && toque.i === i ? 'on' : ''} />)}
              {on && <span ref={agulha} className="agulha" />}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
function useAgulhaDe(ids: string[], dura: number) {
  const atual = useToque()?.id
  return useAgulha(atual && ids.includes(atual) ? atual : '', dura) as React.RefObject<HTMLSpanElement>
}

const PONTUAVEIS = [2, 1, 0.5]
const NOMES = ['Mínima', 'Semínima', 'Colcheia']
/** Ligue o ponto e veja a metade encaixar no fim da nota. */
export function Ponto({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(0)
  const [ponto, setPonto] = useState(true)
  const meu = `${id}:ponto`
  const toque = useTocando(meu)
  const agulha = useAgulha(meu, 4 * TEMPO) as React.RefObject<HTMLSpanElement>
  const t = PONTUAVEIS[k]
  const vale = ponto ? t * 1.5 : t
  const ouve = (i: number, p: boolean) => {
    const v = PONTUAVEIS[i] * (p ? 1.5 : 1)
    tocador.tocar({ id: meu, dura: 4 * TEMPO, gira: true, marcos: [{ em: 0, notas: [57] }, { em: v * TEMPO, notas: [] }], sons: [...clique(4), { em: 0, toca: (at, corte) => soa([45, 52, 57], 'crunch', at, corte('crunch'), { dur: v * TEMPO - 0.06, vel: 0.8 }) }] })
  }
  return (
    <div className="ponto">
      <Escolhas label="Figura" nomes={NOMES} atual={k} onEscolhe={(i) => { setK(i); ouve(i, ponto) }} />
      <div className="ponto-figura"><Figura tempos={t} ponto={ponto} size={130} />
        <button type="button" className="btn" aria-pressed={ponto} onClick={() => { setPonto(!ponto); ouve(k, !ponto) }}>{ponto ? 'Tirar o ponto' : 'Pôr o ponto'}</button>
      </div>
      <div className="ponto-regua" role="img" aria-label={`${frac(t)}${ponto ? ` mais ${frac(t / 2)}` : ''} de 4 tempos`}>
        <span className={`ponto-barra ${toque?.i === 0 ? 'on' : ''}`} style={{ width: `${(t / 4) * 100}%` }}>{frac(t)}</span>
        <span className={`ponto-barra metade ${ponto ? 'posta' : ''} ${toque?.i === 0 ? 'on' : ''}`} style={{ left: `${(t / 4) * 100}%`, width: `${(t / 8) * 100}%` }}>{frac(t / 2)}</span>
        {[1, 2, 3].map((x) => <i key={x} style={{ left: `${x * 25}%` }} />)}
        {toque && <span ref={agulha} className="agulha" />}
      </div>
      <p className="leitura"><strong>{ponto ? `${frac(t)} + ${frac(t / 2)} = ${frac(vale)}` : frac(t)} {vale > 1 ? 'tempos' : 'de tempo'}</strong></p>
      <Tocar id={meu} faz={() => (toque ? tocador.parar() : ouve(k, ponto))}>Ouvir no compasso</Tocar>
    </div>
  )
}

const DELAYS = [{ nome: 'Eco no tempo', de: 0.75 }, { nome: 'Eco fora do tempo', de: 0.62 }]
/** O bpm na mão: o pêndulo acelera, e os milissegundos encolhem. */
export function Andamento({ id }: DemoProps<unknown>) {
  const [bpm, setBpm] = useState(120)
  const [on, setOn] = useState(false)
  const mexe = useMovimento()
  const haste = useRef<HTMLDivElement>(null)
  const luz = useRef<HTMLDivElement>(null)
  const m = useRef<Metronome>(null)
  const lado = useRef(1)
  m.current ??= new Metronome(bpm, 4, (b) => {
    if (b < 0) return
    lado.current *= -1
    const dur = `${60 / m.current!.bpm}s`
    if (haste.current) Object.assign(haste.current.style, { transitionDuration: dur, transform: `rotate(${lado.current * 24}deg)` })
    luz.current?.querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i === b))
  })
  useEffect(() => { m.current!.bpm = bpm }, [bpm])
  useEffect(() => {
    if (!on) return
    const it = m.current!
    tocador.parar()
    it.start()
    return () => it.stop()
  }, [on])
  const toque = useToque()
  // Só um som por vez: chamar um trecho para o metrônomo.
  useEffect(() => { if (toque) setOn(false) }, [toque])
  const batida = 60000 / bpm
  const eco = (k: number) => alterna(`${id}:eco:${k}`, () => {
    const b = 60 / bpm
    const frase = [52, 55, 57, 59]
    return {
      id: `${id}:eco:${k}`, dura: b * 8, marcos: [],
      sons: [...bateria('rock', b * 8, b), ...frase.flatMap((n, i) => [0, 1, 2, 3].map((e): Som => ({ em: (i * 2 + e * DELAYS[k].de) * b, toca: (at, corte) => soa([n], 'limpo', at, corte('limpo'), { dur: b * 0.6, vel: 0.95 * 0.6 ** e }) })))],
    }
  })
  const barras = [['Batida', batida], ['Colcheia', batida / 2], ['Semicolcheia', batida / 4]] as const
  return (
    <div className="andamento">
      <div className="andamento-topo">
        <div className={`pendulo ${mexe ? '' : 'parado'}`} aria-hidden><div ref={haste}><i style={{ bottom: `${30 + ((220 - bpm) / 180) * 50}%` }} /></div></div>
        <div>
          <p className="leitura"><strong><Formula tex={String.raw`\frac{60 000}{${bpm}} = \dest{${Math.round(batida)}}\,\text{ ms}`} /></strong></p>
          <div ref={luz} className="luzes" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} />)}</div>
        </div>
      </div>
      <label className="deslize">{bpm} batidas por minuto<input type="range" min={40} max={220} step={5} value={bpm} onChange={(e) => setBpm(+e.target.value)} /></label>
      <ul className="duracoes">{barras.map(([nome, ms]) => <li key={nome}><span>{nome}</span><i style={{ transform: `scaleX(${ms / 1500})` }} /><b>{Math.round(ms)} ms</b></li>)}</ul>
      <div className="faixas">
        <button type="button" className="btn faixa" aria-pressed={on} onClick={() => setOn(!on)}><Glyph name={on ? 'parar' : 'tocar'} size={18} /> Metrônomo</button>
        {DELAYS.map((d, k) => <Tocar key={d.nome} id={`${id}:eco:${k}`} faz={() => eco(k)}>{d.nome}</Tocar>)}
      </div>
      <p className="muted">O eco no tempo repete a cada ¾ de batida: {Math.round(batida * 0.75)} ms. É só girar o botão do delay até esse número.</p>
    </div>
  )
}

const OITO = ['1', 'e', '2', 'e', '3', 'e', '4', 'e']
const LINHAS: [string, number[]][] = [['Chimbal', [0, 1, 2, 3, 4, 5, 6, 7]], ['Caixa', [2, 6]], ['Bumbo', [0, 4, 5]]]
const JUNTO = [{ nome: 'Palmas no 1 e no 3', em: [0, 4] }, { nome: 'Palmas no 2 e no 4', em: [2, 6] }]
const COLCHEIA = 0.26
/** A batida em grade. Dá para ouvir as palmas nos dois lugares e bater as suas. */
export function Palmas({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(1)
  const [minhas, setMinhas] = useState<number[]>([])
  const [fala, setFala] = useState('')
  const meu = `${id}:palmas`
  const toque = useTocando(meu)
  const agulha = useAgulha(meu, 8 * COLCHEIA) as React.RefObject<HTMLSpanElement>
  const ouve = (i: number) => tocador.tocar({
    id: meu, gira: true, dura: 8 * COLCHEIA, marcos: OITO.map((_, n) => ({ em: n * COLCHEIA, notas: [] })),
    sons: [...bateria('rock', 8 * COLCHEIA, 2 * COLCHEIA), ...(JUNTO[i]?.em ?? []).map((n): Som => ({ em: n * COLCHEIA, toca: palma }))],
  })
  const bato = () => {
    if (!toque) return ouve(k)
    palma(engine.now)
    const p = tocador.posicao()
    if (p === null || p < 0) return
    const n = Math.round(p / COLCHEIA)
    const erro = Math.abs(p - n * COLCHEIA)
    const casa = n % 8
    setMinhas((x) => [...x, casa].slice(-4))
    const onde = casa % 2 ? `no "e" do ${(casa + 1) / 2}` : `no ${casa / 2 + 1}`
    setFala(`Sua palma caiu ${onde}${erro > 0.09 ? ', um pouco fora do tempo' : ''}. ${casa === 2 || casa === 6 ? 'É aí mesmo.' : 'Procure a caixa: 2 e 4.'}`)
  }
  return (
    <div className="batida">
      <Escolhas label="Palmas da plateia" nomes={[...JUNTO.map((x) => x.nome), 'Só eu']} atual={k} onEscolhe={(i) => { setK(i); setMinhas([]); ouve(i) }} />
      <div className="grade" role="img" aria-label={`Bumbo no 1 e no 3, caixa no 2 e no 4${k < 2 ? `, ${JUNTO[k].nome.toLowerCase()}` : ''}`}>
        <div className="grade-linha contagem"><span />{OITO.map((x, n) => <b key={n} className={toque?.i === n ? 'on' : ''}>{x}</b>)}</div>
        {[...LINHAS, ['Palmas', JUNTO[k]?.em ?? []] as [string, number[]]].map(([nome, em]) => (
          <div key={nome} className={`grade-linha ${nome.toLowerCase()}`}><span>{nome}</span>{OITO.map((_, n) => <i key={n} className={`${em.includes(n) ? 'tem' : ''} ${em.includes(n) && toque?.i === n ? 'on' : ''}`} />)}</div>
        ))}
        <div className="grade-linha minhas"><span>Você</span>{OITO.map((_, n) => <i key={n} className={minhas.includes(n) ? (n === 2 || n === 6 ? 'tem certa' : 'tem') : ''} />)}</div>
        {toque && <div className="grade-agulha"><span ref={agulha} className="agulha" /></div>}
      </div>
      <button type="button" className="btn btn-big bater" onPointerDown={(e) => { e.preventDefault(); bato() }} onClick={(e) => { if (e.detail === 0) bato() }}>Bater palma</button>
      <p className="fala" role="status">{fala || (toque ? 'Agora bata junto com a caixa.' : 'Chame a bateria e bata junto.')}</p>
      <Tocar id={meu} faz={() => (toque ? tocador.parar() : ouve(k))}>Ouvir a batida</Tocar>
    </div>
  )
}

const FRACOES = [[4, 4], [3, 4], [5, 4], [6, 8], [7, 8]]
/** Em cima, quantas. Embaixo, qual figura. A roda dá uma volta por compasso. */
export function Fracao({ id }: DemoProps<unknown>) {
  const [[n, d], set] = useState([5, 4])
  const meu = `${id}:fracao`
  const toque = useTocando(meu)
  const ouve = (a: number, b: number) => {
    const p = b === 4 ? 0.46 : 0.23
    tocador.tocar({
      id: meu, gira: true, dura: a * p, marcos: Array.from({ length: a }, (_, i) => ({ em: i * p, notas: [] })),
      sons: Array.from({ length: a }, (_, i): Som[] => [
        { em: i * p, toca: (at) => engine.drum('valsa', i ? 4 : 0, at) },
        { em: i * p, toca: (at, corte) => soa(i ? [40] : [40, 47, 52], 'metal', at, corte('metal'), { dur: p * 0.9, vel: i ? 0.55 : 0.85, abafa: i > 0 }) },
      ]).flat(),
    })
  }
  const vai = (a: number, b: number) => { set([a, b]); ouve(a, b) }
  return (
    <div className="fracao">
      <Escolhas label="Compassos" nomes={FRACOES.map((f) => f.join('/'))} atual={FRACOES.findIndex(([a, b]) => a === n && b === d)} onEscolhe={(i) => vai(FRACOES[i][0], FRACOES[i][1])} />
      <div className="roda-compasso" role="img" aria-label={`${n} ${d === 4 ? 'semínimas' : 'colcheias'} em volta do círculo`}>
        {Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2
          return <span key={`${n}-${i}`} className={`${i ? '' : 'um'} ${toque?.i === i ? 'on' : ''}`} style={{ left: `${50 + Math.sin(a) * 42}%`, top: `${50 - Math.cos(a) * 42}%` }}><Figura tempos={d === 4 ? 1 : 0.5} size={34} /><small>{i + 1}</small></span>
        })}
        <div className="fracao-num"><button type="button" onClick={() => vai(n === 9 ? 2 : n + 1, d)} aria-label={`Quantas: ${n}. Mudar`}>{n}</button><button type="button" onClick={() => vai(n, d === 4 ? 8 : 4)} aria-label={`Figura: ${d === 4 ? 'semínima' : 'colcheia'}. Mudar`}>{d}</button></div>
      </div>
      <p className="leitura"><strong>{n} {d === 4 ? 'semínimas' : 'colcheias'}</strong><span>Toque nos números para mudar.</span></p>
      <Tocar id={meu} faz={() => (toque ? tocador.parar() : ouve(n, d))}>Ouvir o compasso</Tocar>
    </div>
  )
}
