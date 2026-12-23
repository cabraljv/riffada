import { useEffect, useMemo, useRef, useState } from 'react'
import { ChordEar } from '../../audio/chord-ear'
import { engine } from '../../audio/engine'
import { drillKey, type Exercise } from '../../data/exercises'
import { slowest, CEILING } from '../../music/cards'
import { LIBRARY } from '../../music/chords'
import { nextGoal, type Feat } from '../../music/history'
import { spokenChord } from '../../music/theory'
import type { JudgedBy } from '../../types/mode'
import { rustyChords } from '../../rules/memory'
import { log } from '../../log/log'
import { getSave, useStore } from '../../state/store'
import { ChordDiagram } from '../ChordDiagram'
import { Glyph } from '../Glyph'
import { LevelBars } from '../InputPicker'
import { JudgePicker, RoundEnd, Prep } from './frame'
import { useDeck, useSpaceBar, useSaveRound, useStableList, useRoundClock } from './round'
import { useListen, useListenPref } from '../useListen'

const EMPTY_LIST: never[] = []
const FIRST_CHORDS = ['Em', 'E', 'Am']
/** De memória, o desenho aparece sozinho se a pessoa travar. */
const RESCUE_AFTER = 6
type Play = { key: string; s: number; skipped: boolean; peeked: boolean }

function Card({ name, drawing }: { name: string; drawing: boolean }) {
  return (
    <>
      <strong>{name}</strong>
      <span className="card-name">{spokenChord(name)}</span>
      {drawing ? <ChordDiagram name={name} width={190} /> : <span className="card-back">Qual é o desenho?</span>}
    </>
  )
}

/** Cartas de acorde: toque o que a carta pede e ela vira, contra o relógio. `foco` são os acordes que precisam estar no baralho. */
export function ChordCards({ e, variant, focus, onLeave }: { e: Exercise; variant: string; focus: string[]; onLeave: () => void }) {
  const key = drillKey(e.id, variant)
  const fromMemory = variant === 'memory'
  const list = useStore((s) => s.drills[key]) ?? EMPTY_LIST
  const chords = useStore((s) => s.chords)
  const saveRound = useSaveRound(e, variant)
  const logCards = useStore((s) => s.logCards)
  const practiced = useStore((s) => s.practiced)
  const check = useStore((s) => s.checkSetlist)
  const [listen, setListen] = useListenPref()
  const [phase, setPhase] = useState<'before' | 'running' | 'end'>('before')
  const [seconds, setSeconds] = useState(60)
  const [chosenDeck, setChosenDeck] = useState<string[]>(() => {
    const save = getSave()
    const known = Object.keys(save.chords)
    const base = known.length < 2 ? FIRST_CHORDS : known
    // Um acorde só não faz baralho: entram conhecidos para dar o que trocar.
    return focus.length ? [...new Set([...focus.slice(0, 6), ...base])].slice(0, Math.max(3, Math.min(6, focus.length))) : base.slice(0, 12)
  })
  const [paces, setPaces] = useState(() => getSave().paces)
  const deck = useStableList(chosenDeck)
  const weighted = useMemo(() => {
    const rusty = rustyChords(getSave().chords, Date.now())
    return Object.fromEntries(Object.entries(paces).filter(([k]) => !rusty.includes(k)))
  }, [paces])
  const table = useDeck(deck, weighted)
  const plays = useRef<Play[]>([])
  const [count, setCount] = useState(0)
  const [peeked, setPeeked] = useState(false)
  const [heardAs, setHeardAs] = useState('')
  const [error, setError] = useState('')
  const [end, setEnd] = useState<{ v: number; n: number; judgedBy: JudgedBy; feat: Feat; fans: number; slowest: { key: string; s: number }[]; peeks: number } | null>(null)
  const since = useRef(0)
  const [ear] = useState(() => new ChordEar())

  const cancel = (msg: string) => {
    setError(msg)
    setPhase('before')
  }
  const listening = useListen(phase === 'running' && listen, (f) => {
    const r = ear.feed(f, table.current, deck)
    if (!r) return
    if (r.ok) return next(false, r.at)
    setHeardAs(r.name)
    recordPace(false, engine.now - since.current, { heardAs: r.name })
  }, cancel)
  // O minuto só corre com a entrada aberta: a pergunta de permissão não come o tempo.
  const on = phase === 'running' && (!listen || listening)
  useEffect(() => {
    if (on) since.current = engine.now
  }, [on])

  const recordPace = (ok: boolean, s: number, more: { heardAs?: string; skipped?: boolean } = {}) =>
    log.add({ type: 'chord', chord: table.current, how: listen ? 'heard' : 'self-rated', ok, ms: Math.round(s * 1000), ...more })

  const finish = () => {
    const all = plays.current
    const good = all.filter((j) => !j.skipped)
    const judgedBy: JudgedBy = listen ? 'mic' : 'free'
    logCards(all)
    setPaces(getSave().paces)
    for (const c of new Set(good.map((j) => j.key))) practiced(c, true)
    if (!good.length) {
      setEnd(null)
      return cancel(listen ? 'Nenhuma carta virou. Confira a entrada, use som limpo e bata todas as cordas do acorde.' : 'Nenhuma carta virou, então esta rodada não contou.')
    }
    const v = Math.round((good.length * 60) / seconds)
    const r = saveRound({ v, judgedBy, detail: { chords: deck.length } })
    check(e.id)
    engine.jingle('victory')
    setEnd({ v, n: good.length, judgedBy, ...r, slowest: slowest(all), peeks: all.filter((j) => j.peeked).length })
    setPhase('end')
  }
  const left = useRoundClock(on, seconds, finish, () => cancel('A rodada parou porque você saiu da tela.'))

  const next = (skipped: boolean, at = engine.now) => {
    if (!on) return
    const s = at - since.current
    // Toque duplo no botão ou a mesma palhetada não vira duas cartas.
    if (!skipped && s < 0.25) return
    plays.current.push({ key: table.current, s: skipped ? CEILING : Math.min(CEILING, s), skipped, peeked })
    if (!skipped) setCount((c) => c + 1)
    // Pular depois de soar outro acorde já foi contado como erro.
    if (!skipped || !heardAs) recordPace(!skipped, s, skipped ? { skipped } : {})
    since.current = engine.now
    ear.reset()
    setHeardAs('')
    setPeeked(false)
    table.turnCard()
  }
  useSpaceBar(on && !listen, () => next(false))
  useEffect(() => {
    if (!on || !fromMemory || peeked) return
    const t = setTimeout(() => setPeeked(true), RESCUE_AFTER * 1000)
    return () => clearTimeout(t)
  }, [on, fromMemory, peeked, table.n])

  const begin = (so?: string[]) => {
    engine.start()
    const d = so ?? chosenDeck
    setChosenDeck(d)
    setError('')
    setCount(0)
    setPeeked(false)
    setHeardAs('')
    plays.current = []
    ear.reset()
    setPhase('running')
  }
  // Baralho novo chega ao sorteio um instante depois da escolha.
  useEffect(() => {
    if (phase === 'running') table.shuffleDeck()
  }, [phase, deck]) // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'before') {
    const known = Object.keys(chords)
    // Um acorde em foco aparece mesmo sem estar entre os conhecidos.
    const main = [...new Set([...(known.length ? known : FIRST_CHORDS), ...focus])]
    const more = LIBRARY.flatMap((g) => g.chords).filter((c) => !main.includes(c))
    const toggle = (c: string) => setChosenDeck((d) => (d.includes(c) ? d.filter((x) => x !== c) : [...d, c]))
    const chip = (c: string) => <button key={c} className="pill" aria-pressed={chosenDeck.includes(c)} onClick={() => toggle(c)}>{c}</button>
    return (
      <Prep e={e} list={list} judgedBy={listen ? 'mic' : 'free'}>
        <JudgePicker judgedBy={listen ? 'mic' : 'free'} options={['mic', 'free']} onChange={(j) => setListen(j === 'mic')} />
        <fieldset className="deck">
          <legend>{chosenDeck.length} acordes no baralho</legend>
          <div className="pills">{main.map(chip)}</div>
          <details><summary>Acordes que você ainda não marcou</summary><div className="pills">{more.map(chip)}</div></details>
        </fieldset>
        <div className="start-at">
          <div className="segmented" role="radiogroup" aria-label="Duração">
            {[60, 120].map((n) => <button key={n} role="radio" aria-checked={seconds === n} onClick={() => setSeconds(n)}>{n / 60} {n === 60 ? 'minuto' : 'minutos'}</button>)}
          </div>
          <button className="btn btn-big" disabled={chosenDeck.length < 2} onClick={() => begin()}><Glyph name="play" /> Começar</button>
        </div>
        {chosenDeck.length < 2 && <p className="muted">Escolha pelo menos dois acordes.</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <p className="muted">
          {listen ? 'A carta vira quando o app reconhece o acorde. Ele confere o som geral, não corda por corda.' : 'Toque o acorde na guitarra e depois o botão, ou a barra de espaço. Vale a sua palavra.'}
          {fromMemory && ` O desenho aparece sozinho depois de ${RESCUE_AFTER} segundos.`}
        </p>
      </Prep>
    )
  }

  if (phase === 'end' && end) return (
    <RoundEnd e={e} list={list} judgedBy={end.judgedBy} feat={end.feat} fans={end.fans} title={`${end.n} ${end.n === 1 ? 'acorde' : 'acordes'} em ${seconds} segundos`}
      text={<>{nextGoal(e.measure, list, end.judgedBy).text}{fromMemory && (end.peeks ? ` Você viu o desenho em ${end.peeks}.` : ' Tudo sem olhar o desenho.')}</>}>
      <div className="slowest">
        <h3>Os mais lentos</h3>
        <ul>{end.slowest.map((l) => <li key={l.key}><ChordDiagram name={l.key} width={78} /><strong>{l.key}</strong><small>{l.s.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s</small></li>)}</ul>
      </div>
      <div className="row">
        <button className="btn" autoFocus onClick={() => begin()}><Glyph name="repeat" /> De novo</button>
        {end.slowest.length >= 2 && deck.length > 3 && <button className="btn btn-line" onClick={() => begin(end.slowest.map((l) => l.key))}>Só os lentos</button>}
        <button className="btn btn-line" onClick={() => setPhase('before')}>Ajustar</button>
        <button className="btn btn-line" onClick={onLeave}>Voltar ao treino</button>
      </div>
    </RoundEnd>
  )

  return (
    <div className="drill-round">
      <div className="round-top">
        <p className="round-count"><strong>{count}</strong> {count === 1 ? 'acorde' : 'acordes'}</p>
        <p className="round-left">{on ? `${Math.ceil(left)} s` : 'Abrindo a entrada'}</p>
      </div>
      <div className="meter"><i style={{ transform: `scaleX(${left / seconds})` }} /></div>
      <div className="table">
        <div className="card card-behind" aria-hidden />
        <div key={`c${table.n}`} className="card" aria-live="polite"><Card name={table.current} drawing={!fromMemory || peeked} /></div>
        {table.before && <div key={`f${table.n}`} className={`card card-gone ${plays.current[plays.current.length - 1]?.skipped ? 'skipped' : ''}`} aria-hidden><Card name={table.before} drawing /><span className="stamp"><Glyph name={plays.current[plays.current.length - 1]?.skipped ? 'close' : 'check'} size={64} /></span></div>}
      </div>
      <p className="round-next">Depois vem <strong>{table.after}</strong></p>
      {listen ? (
        <div className="round-ear">
          <LevelBars active={on} />
          <p aria-live="polite">{heardAs ? `Soou ${heardAs}. A carta pede ${table.current}.` : `Toque ${table.current}`}</p>
        </div>
      ) : <button className="tap-pad" onPointerDown={() => next(false)} onKeyDown={(k) => { if (k.key === 'Enter' && !k.repeat) next(false) }}>Toquei {table.current}<span className="only-mouse">, ou barra de espaço</span></button>}
      <div className="row round-side">
        {fromMemory && !peeked && <button className="btn btn-line" onClick={() => setPeeked(true)}>Ver o desenho</button>}
        <button className="btn btn-line" onClick={() => next(true)}>Pular</button>
        <button className="btn btn-line" onClick={() => cancel('')}>Parar</button>
      </div>
    </div>
  )
}
