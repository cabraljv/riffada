import { useEffect, useRef, useState } from 'react'
import { NoteEar } from '../../audio/detect'
import { engine } from '../../audio/engine'
import { drillKey, type Exercise } from '../../data/exercises'
import { slowest, CEILING } from '../../music/cards'
import { nextGoal, type Feat } from '../../music/history'
import { SPOKEN } from '../../music/scales'
import { NOTES, noteName, STRING_SPOKEN, TUNING } from '../../music/theory'
import { log } from '../../log/log'
import { getSave, useStore } from '../../state/store'
import { Glyph } from '../Glyph'
import { InputButton } from '../InputPicker'
import { Fretboard, type Signal } from './Fretboard'
import { JudgePicker, RoundEnd, Prep } from './frame'
import { useDeck, useSaveRound, useStableList, useRoundClock } from './round'
import { useListen, useListenPref } from '../useListen'
import type { JudgedBy } from '../../types/mode'

const EMPTY_LIST: never[] = []
const NATURALS = NOTES.filter((n) => n.length === 1)
const buildDeck = (strings: number[], notes: string[]) => strings.flatMap((s) => notes.map((n) => `note:${s}:${n}`))
const DECKS: Record<string, string[]> = {
  low: buildDeck([0, 1], NATURALS),
  all: buildDeck([0, 1, 2, 3, 4, 5], NATURALS),
  sharps: buildDeck([0, 1, 2, 3, 4, 5], NOTES),
}
const parseCard = (k: string) => {
  const [, s, note] = k.split(':')
  const string = Number(s)
  return { string, note, fret: (NOTES.indexOf(note) - (TUNING[string] % 12) + 12) % 12 }
}
const spokenName = (n: string) => SPOKEN[n[0]] + (n[1] ? ' sustenido' : '')
const onString = (c: number) => `${6 - c}ª corda`

/** Caça-notas: o app pede uma nota numa corda, a pessoa acha no braço. */
export function NoteHunt({ e, variant, onLeave }: { e: Exercise; variant: string; onLeave: () => void }) {
  const key = drillKey(e.id, variant)
  const list = useStore((s) => s.drills[key]) ?? EMPTY_LIST
  const saveRound = useSaveRound(e, variant)
  const logCards = useStore((s) => s.logCards)
  const check = useStore((s) => s.checkSetlist)
  const [listen, setListen] = useListenPref()
  const judgedBy: JudgedBy = listen ? 'mic' : 'screen'
  const [phase, setPhase] = useState<'before' | 'running' | 'end'>('before')
  const seconds = 60
  const [paces, setPaces] = useState(() => getSave().paces)
  const table = useDeck(useStableList(DECKS[variant] ?? DECKS.low), paces)
  const { string, note, fret } = parseCard(table.current)
  const plays = useRef<{ key: string; s: number; skipped: boolean; misses: number }[]>([])
  const [count, setCount] = useState(0)
  const [signals, setSignals] = useState<Record<string, Signal>>({})
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [end, setEnd] = useState<{ n: number; total: number; judgedBy: JudgedBy; feat: Feat; fans: number; slowest: { key: string; s: number }[] } | null>(null)
  const since = useRef(0)
  const slips = useRef(0)
  /** A primeira nota errada desta carta. */
  const heardAs = useRef('')
  const [ear] = useState(() => new NoteEar())

  const cancel = (msg: string) => {
    setError(msg)
    setPhase('before')
  }
  const listening = useListen(phase === 'running' && listen, (f) => {
    const r = ear.feed(f, TUNING[string] + fret)
    if (!r) return
    if (r.ok) return next(false)
    slips.current++
    heardAs.current ||= noteName(r.midi)
    setNotice(`Ouvi ${noteName(r.midi)}. Procure ${note} na ${onString(string)}.`)
  }, cancel)
  const on = phase === 'running' && (!listen || listening)
  useEffect(() => {
    if (on) since.current = engine.now
  }, [on])

  const finish = () => {
    const all = plays.current
    // Na tela, chutar é fácil: só vale a nota achada de primeira.
    const good = all.filter((j) => !j.skipped && (listen || !j.misses)).length
    logCards(all)
    setPaces(getSave().paces)
    if (!good) return cancel(listen ? 'Nenhuma nota reconhecida. Confira a entrada e toque uma corda por vez, com som limpo.' : 'Nenhuma nota de primeira, então esta rodada não contou.')
    const r = saveRound({ v: good, judgedBy, ...(listen ? {} : { hits: [good, all.length] as [number, number] }) })
    check(e.id)
    engine.jingle('victory')
    setEnd({ n: good, total: all.length, judgedBy, ...r, slowest: slowest(all) })
    setPhase('end')
  }
  const left = useRoundClock(on, seconds, finish, () => cancel('A rodada parou porque você saiu da tela.'))

  const next = (skipped: boolean) => {
    if (!on) return
    const k = `${string}:${fret}`
    const ms = Math.round((engine.now - since.current) * 1000)
    log.add({
      type: 'fretboard', string: 6 - string, note, fret, how: listen ? 'heard' : 'screen', ok: !skipped && !slips.current, ms,
      ...(heardAs.current ? { heard: heardAs.current } : {}), ...(skipped ? { skipped } : {}),
    })
    plays.current.push({ key: table.current, s: skipped ? CEILING : Math.min(CEILING, engine.now - since.current + (listen ? 0 : slips.current * 2)), skipped, misses: slips.current })
    if (!skipped && (listen || !slips.current)) setCount((c) => c + 1)
    setSignals({ [k]: skipped ? 'tip' : 'right', ...(fret === 0 ? { [`${string}:12`]: skipped ? 'tip' as const : 'right' as const } : {}) })
    setNotice(skipped ? `${note} fica na casa ${fret} da ${onString(string)}.` : '')
    since.current = engine.now
    slips.current = 0
    heardAs.current = ''
    table.turnCard()
  }
  const pick = (s: number, f: number) => {
    if (!on) return
    engine.pluck(s, f, { tone: 'clean', vel: 0.6, dur: 0.6 })
    const got = NOTES[(TUNING[s] + f) % 12]
    if (s === string && got === note) return next(false)
    slips.current++
    heardAs.current ||= got
    // O acerto anterior sai de cena para não parecer a resposta desta.
    setSignals((x) => ({ ...Object.fromEntries(Object.entries(x).filter(([, v]) => v === 'wrong')), [`${s}:${f}`]: 'wrong' }))
    setNotice(s !== string ? `Certo seria na ${onString(string)}. Aí é ${got}.` : `Aí é ${got}. Procure ${note}.`)
  }

  const begin = () => {
    engine.start()
    setError('')
    setCount(0)
    setSignals({})
    setNotice('')
    plays.current = []
    slips.current = 0
    heardAs.current = ''
    table.shuffleDeck()
    setPhase('running')
  }

  if (phase === 'before') return (
    <Prep e={e} list={list} judgedBy={judgedBy}>
      <JudgePicker judgedBy={judgedBy} options={['mic', 'screen']} onChange={(j) => setListen(j === 'mic')} />
      <button className="btn btn-big" onClick={begin}><Glyph name="play" /> Começar o minuto</button>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted">{listen ? 'Toque a nota na sua guitarra. O app reconhece a nota, mas não sabe em que corda ela foi tocada: essa parte é com você.' : 'Aponte a casa certa no braço da tela. Dá para treinar longe da guitarra. Só conta a nota achada de primeira.'}</p>
    </Prep>
  )

  if (phase === 'end' && end) return (
    <RoundEnd e={e} list={list} judgedBy={end.judgedBy} feat={end.feat} fans={end.fans} title={`${end.n} ${end.n === 1 ? 'nota' : 'notas'} em um minuto`}
      text={`${end.judgedBy === 'screen' ? `${end.n} de ${end.total} achadas de primeira. ` : ''}${nextGoal(e.measure, list, end.judgedBy).text}`}>
      <div className="slowest">
        <h3>Vale rever</h3>
        <ul>{end.slowest.map((l) => { const x = parseCard(l.key); return <li key={l.key}><strong>{x.note}</strong><small>{onString(x.string)}, casa {x.fret}</small></li> })}</ul>
      </div>
      <div className="row">
        <button className="btn" autoFocus onClick={begin}><Glyph name="repeat" /> De novo</button>
        <button className="btn btn-line" onClick={() => setPhase('before')}>Ajustar</button>
        <button className="btn btn-line" onClick={onLeave}>Voltar ao treino</button>
      </div>
    </RoundEnd>
  )

  return (
    <div className="drill-round drill-round-notes">
      <div className="round-top">
        <p className="round-count"><strong>{count}</strong> {count === 1 ? 'nota' : 'notas'}</p>
        <p className="round-left">{on ? `${Math.ceil(left)} s` : 'Abrindo a entrada'}</p>
      </div>
      <div className="meter"><i style={{ transform: `scaleX(${left / seconds})` }} /></div>
      <p className="ask-note" aria-live="polite"><strong key={table.n}>{note}</strong><span>{spokenName(note)}, na {onString(string)} ({STRING_SPOKEN[string]})</span></p>
      <p className="ask-help" aria-live="polite">{notice}</p>
      <Fretboard signals={signals} string={string} onPick={listen ? undefined : pick} />
      <div className="row round-side">
        <button className="btn btn-line" onClick={() => next(true)}>Pular e mostrar</button>
        <button className="btn btn-line" onClick={() => cancel('')}>Parar</button>
        {listen && <InputButton listening />}
      </div>
    </div>
  )
}
