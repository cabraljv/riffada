import { useEffect, useMemo, useRef, useState } from 'react'
import { ChordEar } from '../../audio/chord-ear'
import { engine } from '../../audio/engine'
import { chaveDe, type Exercicio } from '../../data/exercicios'
import { lentas, TETO } from '../../music/cartas'
import { LIBRARY } from '../../music/chords'
import { alvo, type Feito } from '../../music/evolucao'
import { spokenChord } from '../../music/theory'
import type { Juiz } from '../../tipos/modo'
import { rustyChords } from '../../regras/memoria'
import { log } from '../../log/log'
import { getSave, useStore } from '../../state/store'
import { ChordDiagram } from '../ChordDiagram'
import { Glyph } from '../Glyph'
import { LevelBars } from '../InputPicker'
import { Avaliador, Fim, Preparo } from './Moldura'
import { useBaralho, useEspaco, useGuardar, useLista, useRelogio } from './rodada'
import { useEscuta, useOuvir } from '../useEscuta'

const VAZIO: never[] = []
const PRIMEIROS = ['Em', 'E', 'Am']
/** De memória, o desenho aparece sozinho se a pessoa travar. */
const SOCORRO = 6
type Jogada = { chave: string; s: number; pulou: boolean; cola: boolean }

function Carta({ nome, desenho }: { nome: string; desenho: boolean }) {
  return (
    <>
      <strong>{nome}</strong>
      <span className="carta-nome">{spokenChord(nome)}</span>
      {desenho ? <ChordDiagram name={nome} width={190} /> : <span className="carta-costas">Qual é o desenho?</span>}
    </>
  )
}

/** Cartas de acorde: toque o que a carta pede e ela vira, contra o relógio. `foco` são os acordes que precisam estar no baralho. */
export function Cartas({ e, variante, foco, onSair }: { e: Exercicio; variante: string; foco: string[]; onSair: () => void }) {
  const key = chaveDe(e.id, variante)
  const memoria = variante === 'memoria'
  const list = useStore((s) => s.treinos[key]) ?? VAZIO
  const chords = useStore((s) => s.chords)
  const guardar = useGuardar(e, variante)
  const logCards = useStore((s) => s.logCards)
  const practiced = useStore((s) => s.practiced)
  const check = useStore((s) => s.checkSetlist)
  const [ouvir, setOuvir] = useOuvir()
  const [fase, setFase] = useState<'antes' | 'valendo' | 'fim'>('antes')
  const [segundos, setSegundos] = useState(60)
  const [baralho, setBaralho] = useState<string[]>(() => {
    const save = getSave()
    const known = Object.keys(save.chords)
    const base = known.length < 2 ? PRIMEIROS : known
    // Um acorde só não faz baralho: entram conhecidos para dar o que trocar.
    return foco.length ? [...new Set([...foco.slice(0, 6), ...base])].slice(0, Math.max(3, Math.min(6, foco.length))) : base.slice(0, 12)
  })
  const [ritmos, setRitmos] = useState(() => getSave().ritmos)
  const deck = useLista(baralho)
  const pesados = useMemo(() => {
    const rusty = rustyChords(getSave().chords, Date.now())
    return Object.fromEntries(Object.entries(ritmos).filter(([k]) => !rusty.includes(k)))
  }, [ritmos])
  const mesa = useBaralho(deck, pesados)
  const jogadas = useRef<Jogada[]>([])
  const [count, setCount] = useState(0)
  const [cola, setCola] = useState(false)
  const [soou, setSoou] = useState('')
  const [error, setError] = useState('')
  const [fim, setFim] = useState<{ v: number; n: number; juiz: Juiz; feito: Feito; fas: number; lentas: { chave: string; s: number }[]; colas: number } | null>(null)
  const since = useRef(0)
  const [ear] = useState(() => new ChordEar())

  const cancel = (msg: string) => {
    setError(msg)
    setFase('antes')
  }
  const listening = useEscuta(fase === 'valendo' && ouvir, (f) => {
    const r = ear.feed(f, mesa.atual, deck)
    if (!r) return
    if (r.ok) return next(false, r.at)
    setSoou(r.nome)
    anota(false, engine.now - since.current, { soou: r.nome })
  }, cancel)
  // O minuto só corre com a entrada aberta: a pergunta de permissão não come o tempo.
  const on = fase === 'valendo' && (!ouvir || listening)
  useEffect(() => {
    if (on) since.current = engine.now
  }, [on])

  const anota = (ok: boolean, s: number, mais: { soou?: string; pulou?: boolean } = {}) =>
    log.ev({ tipo: 'acorde', acorde: mesa.atual, como: ouvir ? 'ouvido' : 'autoavaliado', ok, ms: Math.round(s * 1000), ...mais })

  const finish = () => {
    const all = jogadas.current
    const good = all.filter((j) => !j.pulou)
    const juiz: Juiz = ouvir ? 'mic' : 'livre'
    logCards(all)
    setRitmos(getSave().ritmos)
    for (const c of new Set(good.map((j) => j.chave))) practiced(c, true)
    if (!good.length) {
      setFim(null)
      return cancel(ouvir ? 'Nenhuma carta virou. Confira a entrada, use som limpo e bata todas as cordas do acorde.' : 'Nenhuma carta virou, então esta rodada não contou.')
    }
    const v = Math.round((good.length * 60) / segundos)
    const r = guardar({ v, juiz, obs: `${deck.length} acordes` })
    check(e.id)
    engine.jingle('vitoria')
    setFim({ v, n: good.length, juiz, ...r, lentas: lentas(all), colas: all.filter((j) => j.cola).length })
    setFase('fim')
  }
  const left = useRelogio(on, segundos, finish, () => cancel('A rodada parou porque você saiu da tela.'))

  const next = (pulou: boolean, at = engine.now) => {
    if (!on) return
    const s = at - since.current
    // Toque duplo no botão ou a mesma palhetada não vira duas cartas.
    if (!pulou && s < 0.25) return
    jogadas.current.push({ chave: mesa.atual, s: pulou ? TETO : Math.min(TETO, s), pulou, cola })
    if (!pulou) setCount((c) => c + 1)
    // Pular depois de soar outro acorde já foi contado como erro.
    if (!pulou || !soou) anota(!pulou, s, pulou ? { pulou } : {})
    since.current = engine.now
    ear.reset()
    setSoou('')
    setCola(false)
    mesa.vira()
  }
  useEspaco(on && !ouvir, () => next(false))
  useEffect(() => {
    if (!on || !memoria || cola) return
    const t = setTimeout(() => setCola(true), SOCORRO * 1000)
    return () => clearTimeout(t)
  }, [on, memoria, cola, mesa.n])

  const begin = (so?: string[]) => {
    engine.start()
    const d = so ?? baralho
    setBaralho(d)
    setError('')
    setCount(0)
    setCola(false)
    setSoou('')
    jogadas.current = []
    ear.reset()
    setFase('valendo')
  }
  // Baralho novo chega ao sorteio um instante depois da escolha.
  useEffect(() => {
    if (fase === 'valendo') mesa.embaralha()
  }, [fase, deck]) // eslint-disable-line react-hooks/exhaustive-deps

  if (fase === 'antes') {
    const known = Object.keys(chords)
    // Um acorde em foco aparece mesmo sem estar entre os conhecidos.
    const main = [...new Set([...(known.length ? known : PRIMEIROS), ...foco])]
    const more = LIBRARY.flatMap((g) => g.acordes).filter((c) => !main.includes(c))
    const toggle = (c: string) => setBaralho((d) => (d.includes(c) ? d.filter((x) => x !== c) : [...d, c]))
    const chip = (c: string) => <button key={c} className="pill" aria-pressed={baralho.includes(c)} onClick={() => toggle(c)}>{c}</button>
    return (
      <Preparo e={e} list={list} juiz={ouvir ? 'mic' : 'livre'}>
        <Avaliador juiz={ouvir ? 'mic' : 'livre'} opcoes={['mic', 'livre']} onChange={(j) => setOuvir(j === 'mic')} />
        <fieldset className="deck">
          <legend>{baralho.length} acordes no baralho</legend>
          <div className="pills">{main.map(chip)}</div>
          <details><summary>Acordes que você ainda não marcou</summary><div className="pills">{more.map(chip)}</div></details>
        </fieldset>
        <div className="start-at">
          <div className="segmented" role="radiogroup" aria-label="Duração">
            {[60, 120].map((n) => <button key={n} role="radio" aria-checked={segundos === n} onClick={() => setSegundos(n)}>{n / 60} {n === 60 ? 'minuto' : 'minutos'}</button>)}
          </div>
          <button className="btn btn-big" disabled={baralho.length < 2} onClick={() => begin()}><Glyph name="tocar" /> Começar</button>
        </div>
        {baralho.length < 2 && <p className="muted">Escolha pelo menos dois acordes.</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <p className="muted">
          {ouvir ? 'A carta vira quando o app reconhece o acorde. Ele confere o som geral, não corda por corda.' : 'Toque o acorde na guitarra e depois o botão, ou a barra de espaço. Vale a sua palavra.'}
          {memoria && ` O desenho aparece sozinho depois de ${SOCORRO} segundos.`}
        </p>
      </Preparo>
    )
  }

  if (fase === 'fim' && fim) return (
    <Fim e={e} list={list} juiz={fim.juiz} feito={fim.feito} fas={fim.fas} titulo={`${fim.n} ${fim.n === 1 ? 'acorde' : 'acordes'} em ${segundos} segundos`}
      texto={<>{alvo(e.medida, list, fim.juiz).texto}{memoria && (fim.colas ? ` Você viu o desenho em ${fim.colas}.` : ' Tudo sem olhar o desenho.')}</>}>
      <div className="slowest">
        <h3>Os mais lentos</h3>
        <ul>{fim.lentas.map((l) => <li key={l.chave}><ChordDiagram name={l.chave} width={78} /><strong>{l.chave}</strong><small>{l.s.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s</small></li>)}</ul>
      </div>
      <div className="row">
        <button className="btn" autoFocus onClick={() => begin()}><Glyph name="repetir" /> De novo</button>
        {fim.lentas.length >= 2 && deck.length > 3 && <button className="btn btn-line" onClick={() => begin(fim.lentas.map((l) => l.chave))}>Só os lentos</button>}
        <button className="btn btn-line" onClick={() => setFase('antes')}>Ajustar</button>
        <button className="btn btn-line" onClick={onSair}>Voltar ao treino</button>
      </div>
    </Fim>
  )

  return (
    <div className="rodada">
      <div className="round-top">
        <p className="round-count"><strong>{count}</strong> {count === 1 ? 'acorde' : 'acordes'}</p>
        <p className="round-left">{on ? `${Math.ceil(left)} s` : 'Abrindo a entrada'}</p>
      </div>
      <div className="meter"><i style={{ transform: `scaleX(${left / segundos})` }} /></div>
      <div className="mesa">
        <div className="carta carta-atras" aria-hidden />
        <div key={`c${mesa.n}`} className="carta" aria-live="polite"><Carta nome={mesa.atual} desenho={!memoria || cola} /></div>
        {mesa.antes && <div key={`f${mesa.n}`} className={`carta carta-foi ${jogadas.current[jogadas.current.length - 1]?.pulou ? 'pulou' : ''}`} aria-hidden><Carta nome={mesa.antes} desenho /><span className="carimbo"><Glyph name={jogadas.current[jogadas.current.length - 1]?.pulou ? 'fechar' : 'certo'} size={64} /></span></div>}
      </div>
      <p className="round-next">Depois vem <strong>{mesa.depois}</strong></p>
      {ouvir ? (
        <div className="round-ear">
          <LevelBars active={on} />
          <p aria-live="polite">{soou ? `Soou ${soou}. A carta pede ${mesa.atual}.` : `Toque ${mesa.atual}`}</p>
        </div>
      ) : <button className="tap-pad" onPointerDown={() => next(false)} onKeyDown={(k) => { if (k.key === 'Enter' && !k.repeat) next(false) }}>Toquei {mesa.atual}<span className="only-mouse">, ou barra de espaço</span></button>}
      <div className="row round-side">
        {memoria && !cola && <button className="btn btn-line" onClick={() => setCola(true)}>Ver o desenho</button>}
        <button className="btn btn-line" onClick={() => next(true)}>Pular</button>
        <button className="btn btn-line" onClick={() => cancel('')}>Parar</button>
      </div>
    </div>
  )
}
