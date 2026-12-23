import { useEffect, useRef, useState, type CSSProperties, type Ref, useImperativeHandle } from 'react'
import { AFINADA, type Leitura } from '../../audio/afinador'
import { noteName, notaFalada, stringNumber, TUNING } from '../../music/theory'
import { useStore } from '../../state/store'
import type { CenaAfinador, Mapa } from '../../three/cena-afinador'
import { useLatest, useReducedMotion } from '../hooks'

/** Uma cor por corda, da 6ª à 1ª, só no afinador: aqui não há dedos para confundir. */
const CORES = ['#ff4257', '#ffd21f', '#35b6ff', '#ff9430', '#6be04c', '#c65bff']
const ABRE = 44
/** Centésimos viram ângulo. Perto do centro o leque abre mais: é ali que se acerta. */
const angulo = (c: number) => -Math.sign(c) * ABRE * Math.min(1, Math.abs(c) / 50) ** 0.7
const polar = (r: number, g: number) => `${(r * Math.cos((g * Math.PI) / 180)).toFixed(1)} ${(r * Math.sin((g * Math.PI) / 180)).toFixed(1)}`
const setor = (r1: number, r2: number, a: number, b: number) => `M${polar(r1, a)}L${polar(r2, a)}A${r2} ${r2} 0 0 1 ${polar(r2, b)}L${polar(r1, b)}A${r1} ${r1} 0 0 0 ${polar(r1, a)}Z`
const CERTO = angulo(-AFINADA)
const RISCOS = Array.from({ length: 21 }, (_, i) => (i - 10) * 5)

export type CabecaHandle = { som: (v: number) => void }

/** A mão da guitarra em 3D e, por cima, as letras das tarraxas e o leque que mede a corda da vez. */
export function Cabeca({ l, cordas = TUNING, onCorda, ref }: { l: Leitura; /** Nota de cada corda solta. */ cordas?: number[]; onCorda: (i: number) => void; ref?: Ref<CabecaHandle> }) {
  const caixa = useRef<HTMLDivElement>(null)
  const canhoto = useStore((s) => s.canhoto)
  const parado = useReducedMotion()
  const [mapa, setMapa] = useState<Mapa | null>(null)
  const [cena, setCena] = useState<CenaAfinador | null>(null)
  const esp = canhoto ? -1 : 1
  const { corda, medidor, fase } = l
  const ativa = fase !== 'pronta'
  const certa = l.passou || (l.afinada && l.soando)
  const agora = useLatest({ canhoto })

  useEffect(() => {
    const host = caixa.current!
    const canvas = document.createElement('canvas')
    let c: CenaAfinador | null = null
    let ro: ResizeObserver | null = null
    let saiu = false
    void import('../../three/cena-afinador').then(({ CenaAfinador, mapeia }) => {
      if (saiu) return
      try {
        host.prepend(canvas)
        c = new CenaAfinador(canvas, parado)
        setCena(c)
      } catch {
        // Sem WebGL ficam as letras, as cordas e o leque, que bastam para afinar.
        canvas.remove()
      }
      ro = new ResizeObserver(() => {
        const [w, h] = [host.clientWidth, host.clientHeight]
        if (!w || !h) return
        c?.medida(w, h, agora.current.canhoto)
        setMapa(mapeia(w, h, agora.current.canhoto))
      })
      ro.observe(host)
    })
    return () => {
      saiu = true
      ro?.disconnect()
      c?.solta()
      setCena(null)
      setMapa(null)
    }
  }, [parado, canhoto, agora])

  /** A 1ª corda em Mi é escrita em minúscula, para não confundir com a 6ª. */
  const letra = (i: number) => (i === 5 && cordas[5] === TUNING[5] ? 'e' : noteName(cordas[i]))
  const chave = l.feitas.join()
  useEffect(() => cena?.muda({ corda, feitas: l.feitas, ativa, certa }), [cena, corda, chave, ativa, certa]) // eslint-disable-line react-hooks/exhaustive-deps
  useImperativeHandle(ref, () => ({ som: (v) => cena?.ouve(v) }), [cena])

  const cents = l.cents === null ? null : Math.round(l.cents)
  const seta = cents === null || Math.abs(cents) <= AFINADA ? 0 : Math.sign(-cents)
  const giro = l.cents === null ? 0 : angulo(l.cents)
  const leque = medidor && ativa
  const raio = mapa ? Math.max(13, mapa.u * 0.2) : 0
  const eixo = mapa?.cordas[corda]
  /** O leque inteiro tem uns 385 de raio no desenho e 1,75 pestana de comprimento na guitarra. */
  const tam = mapa ? (mapa.u * 1.75) / 385 : 1
  return (
    <div ref={caixa} className={`cabeca ${l.soando || l.passou ? 'soa' : ''} ${certa ? 'certa' : ''}`} style={{ '--cor': CORES[corda] } as CSSProperties}>
      {mapa && eixo && (
        <svg viewBox={`0 0 ${mapa.w} ${mapa.h}`}>
          {!cena && TUNING.map((_, i) => <path key={i} d={`M${mapa.cordas[i].x} ${mapa.cordas[i].y}h${esp * mapa.w}`} stroke={CORES[i]} strokeWidth={i === corda ? 6 : 3} />)}
          {TUNING.map((_, i) => {
            const vez = i === corda && ativa
            const feita = l.feitas[i] || (vez && l.passou)
            const { x, y } = mapa.tarraxas[i]
            return (
              <g key={i} role="button" tabIndex={0} transform={`translate(${x} ${y}) scale(${raio / 50})`} className={`tarraxa ${vez ? 'vez' : ''} ${feita ? 'feita' : ''} ${i === l.pronta ? 'tocada' : ''}`} style={{ '--cor': CORES[i] } as CSSProperties}
                aria-label={`Afinar a ${stringNumber(i)}ª corda, ${notaFalada(cordas[i])}${feita ? ', afinada' : fase === 'conferir' ? ', falta conferir' : ''}`} aria-current={vez || undefined}
                onClick={() => onCorda(i)} onKeyDown={(e) => { if (e.key === 'Enter') onCorda(i) }}>
                {/* A borboleta do 3D, logo acima, também é alvo do clique. */}
                <rect x="-62" y="-190" width="124" height="250" fill="transparent" />
                <circle r="50" className="tarraxa-placa" />
                <text className="tarraxa-letra">{letra(i)}</text>
                {vez && <circle r="61" pathLength="1" strokeDasharray={`${l.segura} 1`} transform="rotate(-90)" className="tarraxa-anel" />}
                {feita && <circle key="pulso" r="58" className="tarraxa-pulso" />}
                {(feita || fase === 'conferir') && <g className={`selo ${feita ? '' : 'falta'}`} transform="translate(40 -40)"><circle r="25" /><path d="M-11 1l7 8L11 -8" /></g>}
              </g>
            )
          })}
          <g className={`leque ${leque ? '' : 'fora'}`} style={{ transform: `translate(${eixo.x}px, ${eixo.y}px) rotate(${esp * eixo.giro}deg) scale(${tam * esp}, ${tam})` }}>
            <path d={setor(162, 214, -ABRE, ABRE)} className="leque-fundo" />
            <path d={setor(220, 262, -ABRE, ABRE)} className="leque-fundo claro" />
            <path d={setor(162, 262, -CERTO, CERTO)} className="leque-certo" />
            {RISCOS.map((c) => <path key={c} d={`M${polar(c % 25 ? 238 : 226, angulo(c))}L${polar(258, angulo(c))}`} className={c ? 'leque-risco' : 'leque-risco zero'} />)}
            <path d={setor(74, 156, -ABRE, -15)} className="leque-aba" />
            <path d={setor(74, 156, 15, ABRE)} className="leque-aba" />
            <path d={setor(74, 156, -15, 15)} className="leque-janela" />
            <path d="M34 0l14-15 14 15-14 15z" className="leque-guia" />
            <g transform={`translate(118 2) scale(${esp} 1)`}><text className="leque-numero">{cents === null ? '–' : cents > 0 ? `+${Math.min(999, cents)}` : Math.max(-999, cents)}</text></g>
            <g className={`bolha ${cents === null ? 'fora' : ''}`} style={{ transform: `rotate(${giro}deg)` }}>
              <path d="M166 0H292" className="bolha-fio" />
              <g style={{ transform: `translate(338px, 0) rotate(${-giro}deg)` }}>
                {seta !== 0 && <path d={seta > 0 ? 'M0 -84L24 -54H-24Z' : 'M0 84L24 54H-24Z'} className="bolha-seta" />}
                <circle r="44" />
                <g transform={`translate(0 2) scale(${esp} 1)`}><text className="bolha-letra">{letra(corda)}</text></g>
              </g>
            </g>
          </g>
        </svg>
      )}
    </div>
  )
}
