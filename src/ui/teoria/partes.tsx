import { useRef, useState } from 'react'
import { banda, sequencia, tocador, type Roteiro } from '../../audio/teoria-sons'
import type { Trecho } from '../../data/teoria'
import { mod12, pitch, SHARPS, spellChord, type ChordTail } from '../../music/escalas'
import type { Mark } from '../Piano'
import { Glyph } from '../Glyph'
import { timbre, useQuadros, useTimbre, useTocando, useToque } from './toque'
import type { Voz } from '../../music/trecho'

export type DemoProps<D> = { d: D; id: string; trechos: Trecho[] }

export const marcas = (notas: number[], primeira?: number): Partial<Record<number, Mark>> => Object.fromEntries(notas.map((p) => [mod12(p), mod12(p) === primeira ? 'dado' : 'sel']))
export const roteiro = (id: string, t: Omit<Trecho, 'nome'>, voz: Voz = timbre.atual, gira = true): Roteiro =>
  t.banda ? banda(id, t.clip, { ...t.banda, gira }) : sequencia(id, { nome: '', ...t }, voz)
export const toca = (id: string, t: Omit<Trecho, 'nome'>) => (tocador.estado?.id === id ? tocador.parar() : tocador.tocar(roteiro(id, t)))
export const idTrecho = (id: string, i: number) => `${id}:${i}`

/** Qual trecho do cartão está tocando; parado, o último que tocou. */
export function useTrecho(id: string, trechos: Trecho[]) {
  const e = useToque()
  const ultimo = useRef(0)
  const i = e ? trechos.findIndex((_, k) => idTrecho(id, k) === e.id) : -1
  if (i >= 0) ultimo.current = i
  return { trecho: trechos[ultimo.current], n: ultimo.current, toque: i >= 0 ? e : null }
}

/** Botão de tocar e parar, com o andamento do trecho na costura de baixo. */
export function Tocar({ id, faz, children, fraco = true }: { id: string; faz: () => void; children: string; fraco?: boolean }) {
  const on = useTocando(id) !== null
  const barra = useRef<HTMLElement>(null)
  useQuadros(on, () => {
    const p = tocador.posicao()
    if (barra.current && p !== null) barra.current.style.transform = `scaleX(${Math.min(1, Math.max(0, p / (tocador.dura || 1)))})`
  })
  return (
    <button type="button" className={`btn ${fraco ? 'btn-line' : ''} faixa ${on ? 'on' : ''}`} aria-pressed={on} onClick={faz}>
      <Glyph name={on ? 'parar' : 'tocar'} size={18} /> {children}
      {on && <i ref={barra} className="faixa-anda" />}
    </button>
  )
}

export function Faixas({ id, trechos }: { id: string; trechos: Trecho[] }) {
  return <div className="faixas" role="group" aria-label="Ouvir">{trechos.map((t, i) => <Tocar key={t.nome} id={idTrecho(id, i)} faz={() => toca(idTrecho(id, i), t)}>{t.nome}</Tocar>)}</div>
}

const TIMBRES: [Voz, string][] = [['piano', 'Piano'], ['limpo', 'Guitarra'], ['crunch', 'Distorção']]
export function Timbre() {
  const v = useTimbre()
  return (
    <div className="segmented timbre" role="radiogroup" aria-label="Timbre">
      {TIMBRES.map(([k, nome]) => <button key={k} type="button" role="radio" aria-checked={v === k} onClick={() => { tocador.parar(); timbre.troca(k) }}>{nome}</button>)}
    </div>
  )
}

export function Escolhas({ nomes, atual, onEscolhe, label }: { nomes: string[]; atual: number; onEscolhe: (i: number) => void; label: string }) {
  return <div className="parts escolhas" role="group" aria-label={label}>{nomes.map((n, i) => <button key={n} type="button" aria-pressed={i === atual} onClick={() => onEscolhe(i)}>{n}</button>)}</div>
}

/** Nome da nota com a grafia do acorde em que ela está: em E7 é G♯, em Fm é A♭. Sem acorde nem lista, só as naturais têm nome certo. */
export function soletra(m: number, nome = '', grafia: string[] = []) {
  const c = /([A-G][♯♭]*)(m7\(♭5\)|m7|7M|m|7|°)?(?:\/[A-G][♯♭]*)?$/.exec(nome)
  const notas = c ? spellChord(c[1], (c[2] ?? '') as ChordTail) : []
  const p = mod12(Math.round(m))
  return [...notas, ...grafia].find((x) => pitch(x) === p) ?? (SHARPS[p].length === 1 ? SHARPS[p] : null)
}


/** Blocos de um trecho: onde começa, quanto dura e o que toca. */
const blocos = (clip: number[][]) => clip.flatMap((g, i) => {
  if (!g.length) return []
  let fim = i + 1
  while (fim < clip.length && !clip[fim].length) fim++
  return [{ i, g, n: fim - i }]
})
/**
 * A melodia desenhada: altura é agudo, largura é duração. A bola pula de nota em nota.
 * `grafia` são os nomes que o texto ao lado usa. Sem saber se é C♯ ou D♭, melhor não escrever.
 */
export function Melodia({ clip, i, nomes, grafia, rotulo }: { clip: number[][]; i: number; nomes?: string[]; grafia?: string[]; rotulo: string }) {
  const bs = blocos(clip)
  // Numa fila de acordes o baixo ganha uma faixa só dele: longe do resto, ele esmagaria o desenho.
  const comBaixo = bs.every((b) => b.g.length > 3)
  const todas = bs.flatMap((b) => (comBaixo ? b.g.slice(1) : b.g))
  const [lo, hi] = [Math.min(...todas), Math.max(...todas)]
  const [W, H] = [900, 330]
  const w = W / clip.length
  const chao = comBaixo ? 122 : 62
  const y = (m: number, j = 1) => (comBaixo && j === 0 ? H - 62 : H - chao - ((m - lo) / Math.max(1, hi - lo)) * (H - chao - 68))
  const topo = (g: number[]) => Math.max(...g)
  const agora = bs[i]
  // Num trecho longo os nomes não cabem, e num ritmo de uma nota só eles não dizem nada.
  const nome = (m: number, k: number) => (Math.abs(m - Math.round(m)) < 0.02 ? soletra(m, nomes?.[k], grafia) : null)
  const escreve = hi > lo && bs.length <= 16 && bs.every((b, k) => b.g.every((m) => nome(m, k)))
  return (
    <svg className="melodia" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={rotulo}>
      <polyline className="melodia-fio" points={bs.map((b) => `${(b.i + b.n / 2) * w},${y(topo(b.g))}`).join(' ')} />
      {bs.map((b, k) => b.g.map((m, j) => (
        <g key={`${k}-${j}`} className={`melodia-nota ${k === i ? 'on' : k < i ? 'foi' : ''}`} style={{ animationDelay: `${k * 45}ms` }}>
          <rect className={comBaixo && j === 0 ? 'baixo' : ''} x={b.i * w + 4} y={y(m, j) - 15} width={Math.max(8, b.n * w - 8)} height="30" rx="10" />
          {escreve && b.n * w > 34 && <text x={(b.i + b.n / 2) * w} y={y(m, j) + 7}>{nome(m, k)}</text>}
        </g>
      )))}
      {agora && <circle className="melodia-bola" r="11" style={{ transform: `translate(${(agora.i + agora.n / 2) * w}px, ${y(topo(agora.g)) - 32}px)` }} />}
      {nomes && bs.map((b, k) => <text key={k} className={`melodia-nome ${k === i ? 'on' : ''}`} x={(b.i + b.n / 2) * w} y={H - 12}>{nomes[k]}</text>)}
    </svg>
  )
}

/** Quantas vezes girar para a próxima tônica, contando voltas. */
export function useGiro(inicio = 0) {
  const [g, set] = useState(inicio)
  return [g, (d: number) => set((x) => x + d)] as const
}
