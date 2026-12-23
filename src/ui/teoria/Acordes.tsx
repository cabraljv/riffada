import { useEffect, useRef, useState } from 'react'
import { nota, ouvido, sequencia, tocador } from '../../audio/teoria-sons'
import type { Demo } from '../../data/teoria'
import { cifra, KEYS } from '../../data/teoria/ajuda'
import { DEGREES, harmonicField, mod12, pitch, SHARPS, spellChord, spellScale, type ChordTail } from '../../music/escalas'
import { Clock } from '../Clock'
import { useLatest } from '../hooks'
import { Piano } from '../Piano'
import { Glyph } from '../Glyph'
import { Lona, traca } from './Lona'
import { Escolhas, idTrecho, marcas, roteiro, soletra, Tocar, useTrecho, type DemoProps } from './partes'
import { timbre, tocaAcorde, tocaBanda, tocaNota, useMovimento, usePulso, useQuadros, useTocando } from './toque'

type Of<T extends Demo['t']> = DemoProps<Extract<Demo, { t: T }>>
const cauda = (c: string) => [/^[A-G][♯♭]*/.exec(c)![0], c.replace(/^[A-G][♯♭]*/, '')] as [string, ChordTail]

export function Quadro({ d, id, trechos }: Of<'quadro'>) {
  const { trecho, toque } = useTrecho(id, trechos)
  const [tocado, bate] = usePulso(700)
  const todos = d.linhas.flatMap((l) => l.acordes)
  const agora = toque ? (toque.i < 0 ? null : trecho.clip.length === todos.length ? toque.i : todos.indexOf(trecho.nomes?.[toque.i] ?? '')) : null
  let n = -1
  return (
    <dl className={`chord-table ${d.comuns ? 'familias' : ''}`}>
      {d.linhas.map((l) => {
        const vozes = l.acordes.map((c) => spellChord(...cauda(c)))
        const comum = d.comuns ? vozes[0].filter((x) => vozes.every((v) => v.includes(x))) : []
        return (
          <div key={l.nome}>
            <dt>{l.nome}{comum.length > 0 && <small> em comum: {comum.join(' e ')}</small>}</dt>
            {l.acordes.map((a, i) => {
              n++
              const eu = n
              const on = agora === eu || tocado[0] === eu
              return (
                <dd key={i}>
                  <button type="button" className={on ? 'on' : ''} onClick={() => { bate([eu]); tocaAcorde(cifra(a)) }} aria-label={`Ouvir ${a}`}>
                    <strong>{a}</strong>
                    {d.comuns && <small>{vozes[i].map((x) => <b key={x} className={comum.includes(x) ? 'on' : ''}>{x}</b>)}</small>}
                  </button>
                </dd>
              )
            })}
          </div>
        )
      })}
    </dl>
  )
}

const [VW, VH] = [900, 430]
/** De cada nota do acorde sai um fio até a mais próxima do seguinte. O baixo anda sozinho. */
const fios = (a: number[], b: number[]) => [
  [a[0], b[0]] as const,
  ...a.slice(1).map((m) => [m, b.slice(1).reduce((x, y) => (Math.abs(y - m) < Math.abs(x - m) || (Math.abs(y - m) === Math.abs(x - m) && y < x) ? y : x))] as const),
]
const MODOS = ['Só o baixo', 'Acordes', 'Banda']
/** Acordes em fila, com as vozes ligadas. Fio grosso é passo de um semitom: é ele que empurra. */
export function Vozes({ d, id, trechos }: Of<'vozes'>) {
  const { trecho, n, toque } = useTrecho(id, trechos)
  const [modo, setModo] = useState(d.baixo ? 0 : 2)
  const [tocado, bate] = usePulso(700)
  const agulha = useRef<SVGLineElement>(null)
  useQuadros(!!toque, () => {
    const p = tocador.posicao()
    // O trecho solto deixa o último acorde morrer; a agulha para no fim dele.
    const util = modo === 2 ? tocador.dura : tocador.dura - 0.9
    if (agulha.current && p !== null) agulha.current.style.transform = `translateX(${Math.min(1, Math.max(0, p / util)) * VW}px)`
  })
  const { clip, nomes = [] } = trecho
  const w = VW / clip.length
  const todas = clip.flat()
  const [lo, hi] = [Math.min(...todas), Math.max(...todas)]
  const y = (m: number) => VH - 34 - ((m - lo) / (hi - lo)) * (VH - 68)
  const x = (i: number) => (i + 0.5) * w
  const tocar = (i: number, m: number) => {
    const t = trechos[i]
    const eu = idTrecho(id, i)
    if (m === 2) return tocador.tocar(roteiro(eu, { ...t, banda: t.banda ?? {} }))
    tocador.tocar(sequencia(eu, { nome: '', clip: m ? t.clip : t.clip.map((c) => [c[0]]), passo: t.passo ?? 0.8 }, timbre.atual))
  }
  const mudo = (g: number) => modo === 0 && g > 0
  return (
    <>
      <div className="row centro">
        <Escolhas label="O que tocar" nomes={d.baixo ? MODOS : MODOS.slice(1)} atual={d.baixo ? modo : modo - 1} onEscolhe={(i) => { const m = d.baixo ? i : i + 1; setModo(m); if (toque) tocar(n, m) }} />
      </div>
      <div className="vozes">
        <svg viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label={`Acordes ${nomes.join(', ')}, com as notas ligadas`}>
          {toque && toque.i >= 0 && <rect className="vozes-agora" x={toque.i * w} width={w} height={VH} rx="16" />}
          {clip.slice(1).map((b, i) => fios(clip[i], b).map(([de, para], g) => {
            const passo = Math.abs(de - para)
            return <line key={`${n}-${i}-${g}`} x1={x(i)} y1={y(de)} x2={x(i + 1)} y2={y(para)} pathLength={1} className={`${passo === 1 ? 'semi' : ''} ${g === 0 ? 'grave' : ''} ${mudo(g) ? 'mudo' : ''}`} style={{ animationDelay: `${i * 90}ms` }} />
          }))}
          {clip.map((c, i) => c.map((m, g) => {
            const on = toque?.i === i || tocado[0] === i
            return <g key={`${n}-${i}-${g}`} className={`voz ${on ? 'on' : ''} ${g === 0 ? 'grave' : ''} ${mudo(g) ? 'mudo' : ''}`} style={{ transform: `translate(${x(i)}px, ${y(m)}px)` }}><circle r="19" /><text y="7">{soletra(m, nomes[i]) ?? SHARPS[mod12(m)]}</text></g>
          }))}
          {toque && <line ref={agulha} className="vozes-agulha" y1="0" y2={VH} />}
        </svg>
        <div className="vozes-nomes" style={{ gridTemplateColumns: `repeat(${clip.length}, minmax(0, 1fr))` }}>
          {clip.map((c, i) => <button key={i} type="button" className={toque?.i === i || tocado[0] === i ? 'on' : ''} onClick={() => { bate([i]); tocaAcorde(modo ? c : [c[0]]) }} aria-label={`Ouvir ${nomes[i]}`}>{nomes[i]}</button>)}
        </div>
      </div>
      <div className="faixas" role="group" aria-label="Ouvir">{trechos.map((t, i) => <Tocar key={t.nome} id={idTrecho(id, i)} faz={() => (tocador.estado?.id === idTrecho(id, i) ? tocador.parar() : tocar(i, modo))}>{t.nome}</Tocar>)}</div>
    </>
  )
}
const CAIXAS = 4
/** Os sete acordes do tom. Os últimos quatro que você tocar viram uma roda com banda. */
export function Campo({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(1)
  const [roda, setRoda] = useState<number[]>([])
  const [tocado, bate] = usePulso(900)
  const tom = KEYS[k]
  const campo = harmonicField(tom)
  const escala = spellScale(tom, 'maior').map(pitch)
  const [sobe, gira] = [`${id}:campo`, `${id}:roda`]
  const subindo = useTocando(sobe)
  const rodando = useTocando(gira)
  const agora = subindo ? subindo.i : rodando ? roda[rodando.i] : tocado[0]
  const aceso = subindo?.notas ?? rodando?.notas ?? (agora === undefined || agora < 0 ? [] : cifra(campo[agora]))
  const poe = (i: number) => {
    tocador.parar()
    bate([i])
    tocaAcorde(cifra(campo[i]))
    setRoda([...roda, i].slice(-CAIXAS))
  }
  const troca = (n: number) => { tocador.parar(); setK((k + n + KEYS.length) % KEYS.length) }
  return (
    <>
      <div className="row centro">
        <button type="button" className="round" onClick={() => troca(-1)} aria-label="Tom anterior"><Glyph name="menos" /></button>
        <strong className="tom-atual">{tom} maior</strong>
        <button type="button" className="round" onClick={() => troca(1)} aria-label="Próximo tom"><Glyph name="mais" /></button>
      </div>
      <Clock marks={marcas(escala, pitch(tom))} path={escala} aceso={aceso} onSom={tocaNota} label={`Escala de ${tom} maior com o acorde da vez`} />
      <div className="campo" role="group" aria-label={`Campo harmônico de ${tom}`}>
        {campo.map((c, i) => <button key={c} type="button" className={`${[0, 3, 4].includes(i) ? 'maior' : i === 6 ? 'dim' : 'menor'} ${agora === i ? 'on' : ''}`} onClick={() => poe(i)}><small>{DEGREES[i]}</small><strong>{c}</strong></button>)}
      </div>
      <div className="roda">
        <ol aria-label="Sua roda de acordes">{Array.from({ length: CAIXAS }, (_, i) => <li key={i} className={rodando?.i === i ? 'on' : ''}>{roda[i] === undefined ? '' : campo[roda[i]]}</li>)}</ol>
        <Tocar id={gira} fraco={false} faz={() => (roda.length ? tocaBanda(gira, roda.map((i) => cifra(campo[i]))) : poe(0))}>{roda.length ? 'Tocar com banda' : 'Escolha um acorde'}</Tocar>
        <Tocar id={sobe} faz={() => (subindo ? tocador.parar() : tocador.tocar(sequencia(sobe, { nome: '', clip: campo.map(cifra), passo: 0.62 }, timbre.atual)))}>Subir os sete</Tocar>
      </div>
    </>
  )
}

/** Uma banda em roda e só as notas certas na mão. Também pelas teclas 1, 2, 3… */
export function Improviso({ d, id }: Of<'improviso'>) {
  const meu = `${id}:improviso`
  const toque = useTocando(meu)
  const [soando, bate] = usePulso(260)
  const mexe = useMovimento()
  const base = () => tocador.tocar(roteiro(meu, { clip: d.base, banda: d.banda }))
  const solta = (m: number) => {
    if (!tocador.estado) base()
    bate([m])
    nota([m], 'crunch', { dur: 0.7, vel: 0.95 })
  }
  const tecla = useLatest((e: KeyboardEvent) => {
    const i = Number(e.key) - 1
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !(i >= 0 && i < d.notas.length)) return
    solta(d.notas[i])
  })
  useEffect(() => {
    const f = (e: KeyboardEvent) => tecla.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [tecla])
  return (
    <>
      <Lona className="onda-viva" rotulo="Som da banda e do seu solo" acorda={`${!!toque}-${soando}`} desenha={({ g, w, h, cor }) => {
        const a = ouvido()
        g.lineWidth = 3
        g.strokeStyle = cor(soando.length ? 'enxofre' : 'roxo')
        if (!toque || !a || !mexe) {
          traca(g, w, h / 2, 0, () => 0)
          return false
        }
        const s = new Float32Array(1024)
        a.getFloatTimeDomainData(s)
        traca(g, w, h / 2, h * 0.9, (x) => Math.max(-0.5, Math.min(0.5, s[Math.min(1023, Math.floor(x * 1023))])))
        return true
      }} />
      <div className="solo" role="group" aria-label="Notas para improvisar">
        {d.notas.map((m, i) => (
          <button key={m} type="button" className={soando[0] === m ? 'on' : ''} onPointerDown={(e) => { e.preventDefault(); solta(m) }} onClick={(e) => { if (e.detail === 0) solta(m) }}>
            <strong>{d.nomes[i]}</strong><kbd>{i + 1}</kbd>
          </button>
        ))}
      </div>
      {d.piano && <Piano marks={marcas(d.notas)} labels={Object.fromEntries(d.notas.map((m, i) => [mod12(m), d.nomes[i]]))} aceso={soando} onSom={solta} label="As notas da pentatônica no teclado" />}
      <Tocar id={meu} fraco={false} faz={() => (toque ? tocador.parar() : base())}>{toque ? 'Parar a banda' : 'Chamar a banda'}</Tocar>
      <p className="muted">Toque sem medo, em qualquer ordem. No teclado do computador, use as teclas de 1 a {d.notas.length}.</p>
    </>
  )
}
