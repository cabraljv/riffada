import { useEffect, useRef, useState } from 'react'
import { NoteEar } from '../../audio/detect'
import { engine } from '../../audio/engine'
import { chaveDe, type Exercicio } from '../../data/exercicios'
import { lentas, TETO } from '../../music/cartas'
import { alvo, type Feito } from '../../music/evolucao'
import { SPOKEN } from '../../music/escalas'
import { NOTES, noteName, STRING_SPOKEN, TUNING } from '../../music/theory'
import { log } from '../../log/log'
import { getSave, useStore } from '../../state/store'
import { Glyph } from '../Glyph'
import { InputButton } from '../InputPicker'
import { Braco, type Sinal } from './Braco'
import { Avaliador, Fim, Preparo } from './Moldura'
import { useBaralho, useGuardar, useLista, useRelogio } from './rodada'
import { useEscuta, useOuvir } from '../useEscuta'
import type { Juiz } from '../../tipos/modo'

const VAZIO: never[] = []
const NATURAIS = NOTES.filter((n) => n.length === 1)
const monta = (cordas: number[], notas: string[]) => cordas.flatMap((s) => notas.map((n) => `nota:${s}:${n}`))
const BARALHOS: Record<string, string[]> = {
  graves: monta([0, 1], NATURAIS),
  todas: monta([0, 1, 2, 3, 4, 5], NATURAIS),
  sustenidos: monta([0, 1, 2, 3, 4, 5], NOTES),
}
const le = (k: string) => {
  const [, s, nota] = k.split(':')
  const corda = Number(s)
  return { corda, nota, casa: (NOTES.indexOf(nota) - (TUNING[corda] % 12) + 12) % 12 }
}
const falada = (n: string) => SPOKEN[n[0]] + (n[1] ? ' sustenido' : '')
const naCorda = (c: number) => `${6 - c}ª corda`

/** Caça-notas: o app pede uma nota numa corda, a pessoa acha no braço. */
export function Notas({ e, variante, onSair }: { e: Exercicio; variante: string; onSair: () => void }) {
  const key = chaveDe(e.id, variante)
  const list = useStore((s) => s.treinos[key]) ?? VAZIO
  const guardar = useGuardar(e, variante)
  const logCards = useStore((s) => s.logCards)
  const check = useStore((s) => s.checkSetlist)
  const [ouvir, setOuvir] = useOuvir()
  const juiz: Juiz = ouvir ? 'mic' : 'tela'
  const [fase, setFase] = useState<'antes' | 'valendo' | 'fim'>('antes')
  const segundos = 60
  const [ritmos, setRitmos] = useState(() => getSave().ritmos)
  const mesa = useBaralho(useLista(BARALHOS[variante] ?? BARALHOS.graves), ritmos)
  const { corda, nota, casa } = le(mesa.atual)
  const jogadas = useRef<{ chave: string; s: number; pulou: boolean; erros: number }[]>([])
  const [count, setCount] = useState(0)
  const [sinais, setSinais] = useState<Record<string, Sinal>>({})
  const [aviso, setAviso] = useState('')
  const [error, setError] = useState('')
  const [fim, setFim] = useState<{ n: number; total: number; juiz: Juiz; feito: Feito; fas: number; lentas: { chave: string; s: number }[] } | null>(null)
  const since = useRef(0)
  const slips = useRef(0)
  /** A primeira nota errada desta carta. */
  const soou = useRef('')
  const [ear] = useState(() => new NoteEar())

  const cancel = (msg: string) => {
    setError(msg)
    setFase('antes')
  }
  const listening = useEscuta(fase === 'valendo' && ouvir, (f) => {
    const r = ear.feed(f, TUNING[corda] + casa)
    if (!r) return
    if (r.ok) return next(false)
    slips.current++
    soou.current ||= noteName(r.midi)
    setAviso(`Ouvi ${noteName(r.midi)}. Procure ${nota} na ${naCorda(corda)}.`)
  }, cancel)
  const on = fase === 'valendo' && (!ouvir || listening)
  useEffect(() => {
    if (on) since.current = engine.now
  }, [on])

  const finish = () => {
    const all = jogadas.current
    // Na tela, chutar é fácil: só vale a nota achada de primeira.
    const good = all.filter((j) => !j.pulou && (ouvir || !j.erros)).length
    logCards(all)
    setRitmos(getSave().ritmos)
    if (!good) return cancel(ouvir ? 'Nenhuma nota reconhecida. Confira a entrada e toque uma corda por vez, com som limpo.' : 'Nenhuma nota de primeira, então esta rodada não contou.')
    const r = guardar({ v: good, juiz, ...(ouvir ? {} : { de: [good, all.length] as [number, number] }) })
    check(e.id)
    engine.jingle('vitoria')
    setFim({ n: good, total: all.length, juiz, ...r, lentas: lentas(all) })
    setFase('fim')
  }
  const left = useRelogio(on, segundos, finish, () => cancel('A rodada parou porque você saiu da tela.'))

  const next = (pulou: boolean) => {
    if (!on) return
    const k = `${corda}:${casa}`
    const ms = Math.round((engine.now - since.current) * 1000)
    log.ev({
      tipo: 'braco', corda: 6 - corda, nota, casa, como: ouvir ? 'ouvido' : 'tela', ok: !pulou && !slips.current, ms,
      ...(soou.current ? { soou: soou.current } : {}), ...(pulou ? { pulou } : {}),
    })
    jogadas.current.push({ chave: mesa.atual, s: pulou ? TETO : Math.min(TETO, engine.now - since.current + (ouvir ? 0 : slips.current * 2)), pulou, erros: slips.current })
    if (!pulou && (ouvir || !slips.current)) setCount((c) => c + 1)
    setSinais({ [k]: pulou ? 'dica' : 'certo', ...(casa === 0 ? { [`${corda}:12`]: pulou ? 'dica' as const : 'certo' as const } : {}) })
    setAviso(pulou ? `${nota} fica na casa ${casa} da ${naCorda(corda)}.` : '')
    since.current = engine.now
    slips.current = 0
    soou.current = ''
    mesa.vira()
  }
  const pick = (s: number, f: number) => {
    if (!on) return
    engine.pluck(s, f, { tone: 'limpo', vel: 0.6, dur: 0.6 })
    const got = NOTES[(TUNING[s] + f) % 12]
    if (s === corda && got === nota) return next(false)
    slips.current++
    soou.current ||= got
    // O acerto anterior sai de cena para não parecer a resposta desta.
    setSinais((x) => ({ ...Object.fromEntries(Object.entries(x).filter(([, v]) => v === 'errado')), [`${s}:${f}`]: 'errado' }))
    setAviso(s !== corda ? `Certo seria na ${naCorda(corda)}. Aí é ${got}.` : `Aí é ${got}. Procure ${nota}.`)
  }

  const begin = () => {
    engine.start()
    setError('')
    setCount(0)
    setSinais({})
    setAviso('')
    jogadas.current = []
    slips.current = 0
    soou.current = ''
    mesa.embaralha()
    setFase('valendo')
  }

  if (fase === 'antes') return (
    <Preparo e={e} list={list} juiz={juiz}>
      <Avaliador juiz={juiz} opcoes={['mic', 'tela']} onChange={(j) => setOuvir(j === 'mic')} />
      <button className="btn btn-big" onClick={begin}><Glyph name="tocar" /> Começar o minuto</button>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted">{ouvir ? 'Toque a nota na sua guitarra. O app reconhece a nota, mas não sabe em que corda ela foi tocada: essa parte é com você.' : 'Aponte a casa certa no braço da tela. Dá para treinar longe da guitarra. Só conta a nota achada de primeira.'}</p>
    </Preparo>
  )

  if (fase === 'fim' && fim) return (
    <Fim e={e} list={list} juiz={fim.juiz} feito={fim.feito} fas={fim.fas} titulo={`${fim.n} ${fim.n === 1 ? 'nota' : 'notas'} em um minuto`}
      texto={`${fim.juiz === 'tela' ? `${fim.n} de ${fim.total} achadas de primeira. ` : ''}${alvo(e.medida, list, fim.juiz).texto}`}>
      <div className="slowest">
        <h3>Vale rever</h3>
        <ul>{fim.lentas.map((l) => { const x = le(l.chave); return <li key={l.chave}><strong>{x.nota}</strong><small>{naCorda(x.corda)}, casa {x.casa}</small></li> })}</ul>
      </div>
      <div className="row">
        <button className="btn" autoFocus onClick={begin}><Glyph name="repetir" /> De novo</button>
        <button className="btn btn-line" onClick={() => setFase('antes')}>Ajustar</button>
        <button className="btn btn-line" onClick={onSair}>Voltar ao treino</button>
      </div>
    </Fim>
  )

  return (
    <div className="rodada rodada-notas">
      <div className="round-top">
        <p className="round-count"><strong>{count}</strong> {count === 1 ? 'nota' : 'notas'}</p>
        <p className="round-left">{on ? `${Math.ceil(left)} s` : 'Abrindo a entrada'}</p>
      </div>
      <div className="meter"><i style={{ transform: `scaleX(${left / segundos})` }} /></div>
      <p className="ask-note" aria-live="polite"><strong key={mesa.n}>{nota}</strong><span>{falada(nota)}, na {naCorda(corda)} ({STRING_SPOKEN[corda]})</span></p>
      <p className="ask-help" aria-live="polite">{aviso}</p>
      <Braco sinais={sinais} corda={corda} onPick={ouvir ? undefined : pick} />
      <div className="row round-side">
        <button className="btn btn-line" onClick={() => next(true)}>Pular e mostrar</button>
        <button className="btn btn-line" onClick={() => cancel('')}>Parar</button>
        {ouvir && <InputButton listening />}
      </div>
    </div>
  )
}
