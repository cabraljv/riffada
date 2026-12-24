import { useEffect, useRef, useState } from 'react'
import { NoteEar } from '../../audio/detect'
import { engine } from '../../audio/engine'
import { drillKey, type Exercise } from '../../data/exercises'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { slowest, CEILING } from '../../music/cards'
import { nextGoal, type Feat } from '../../music/history'
import { NOTES, noteName, stringNumber, TUNING } from '../../music/theory'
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

/** Note hunt: the app asks for a note on a string, the person finds it on the neck. */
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
  /** The first wrong note on this card. */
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
    setNotice(t.practice.notes.heard(noteName(r.midi), note, say.string(string)))
  }, cancel)
  const on = phase === 'running' && (!listen || listening)
  useEffect(() => {
    if (on) since.current = engine.now
  }, [on])

  const finish = () => {
    const all = plays.current
    // On screen, guessing is easy: only a note found on the first try counts.
    const good = all.filter((j) => !j.skipped && (listen || !j.misses)).length
    logCards(all)
    setPaces(getSave().paces)
    if (!good) return cancel(listen ? t.practice.notes.nothingHeard : t.practice.notes.nothingFound)
    const r = saveRound({ v: good, judgedBy, ...(listen ? {} : { hits: [good, all.length] as [number, number] }) })
    check(e.id)
    engine.jingle('victory')
    setEnd({ n: good, total: all.length, judgedBy, ...r, slowest: slowest(all) })
    setPhase('end')
  }
  const left = useRoundClock(on, seconds, finish, () => cancel(t.practice.round.leftScreen))

  const next = (skipped: boolean) => {
    if (!on) return
    const k = `${string}:${fret}`
    const ms = Math.round((engine.now - since.current) * 1000)
    log.add({
      type: 'fretboard', string: stringNumber(string), note, fret, how: listen ? 'heard' : 'screen', ok: !skipped && !slips.current, ms,
      ...(heardAs.current ? { heard: heardAs.current } : {}), ...(skipped ? { skipped } : {}),
    })
    plays.current.push({ key: table.current, s: skipped ? CEILING : Math.min(CEILING, engine.now - since.current + (listen ? 0 : slips.current * 2)), skipped, misses: slips.current })
    if (!skipped && (listen || !slips.current)) setCount((c) => c + 1)
    setSignals({ [k]: skipped ? 'shown' : 'right', ...(fret === 0 ? { [`${string}:12`]: skipped ? 'shown' as const : 'right' as const } : {}) })
    setNotice(skipped ? t.practice.notes.answer(note, fret, say.string(string)) : '')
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
    // The previous right answer leaves, so as not to look like the answer to this one.
    setSignals((x) => ({ ...Object.fromEntries(Object.entries(x).filter(([, v]) => v === 'wrong')), [`${s}:${f}`]: 'wrong' }))
    setNotice(s !== string ? t.practice.notes.otherString(say.string(string), got) : t.practice.notes.otherNote(got, note))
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

  const p = t.practice.notes
  if (phase === 'before') return (
    <Prep e={e} list={list} judgedBy={judgedBy}>
      <JudgePicker judgedBy={judgedBy} options={['mic', 'screen']} onChange={(j) => setListen(j === 'mic')} />
      <button className="btn btn-big" onClick={begin}><Glyph name="play" /> {p.start}</button>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted">{listen ? p.howHeard : p.howScreen}</p>
    </Prep>
  )

  if (phase === 'end' && end) return (
    <RoundEnd e={e} list={list} judgedBy={end.judgedBy} feat={end.feat} fans={end.fans} title={p.result(end.n)}
      text={`${end.judgedBy === 'screen' ? `${p.firstTry(end.n, end.total)} ` : ''}${say.goal(nextGoal(e.measure, list, end.judgedBy))}`}>
      <div className="slowest">
        <h3>{p.review}</h3>
        <ul>{end.slowest.map((l) => { const x = parseCard(l.key); return <li key={l.key}><strong>{x.note}</strong><small>{say.string(x.string)}, {t.music.fret(x.fret)}</small></li> })}</ul>
      </div>
      <div className="row">
        <button className="btn" autoFocus onClick={begin}><Glyph name="repeat" /> {t.practice.round.again}</button>
        <button className="btn btn-line" onClick={() => setPhase('before')}>{t.practice.round.adjust}</button>
        <button className="btn btn-line" onClick={onLeave}>{t.practice.tool.toPractice}</button>
      </div>
    </RoundEnd>
  )

  return (
    <div className="drill-round drill-round-notes">
      <div className="round-top">
        <p className="round-count"><strong>{count}</strong> {p.unit(count)}</p>
        <p className="round-left">{on ? t.practice.round.seconds(String(Math.ceil(left))) : t.practice.round.opening}</p>
      </div>
      <div className="meter"><i style={{ transform: `scaleX(${left / seconds})` }} /></div>
      <p className="ask-note" aria-live="polite"><strong key={table.n}>{note}</strong><span>{p.where(say.spokenLetter(note), say.string(string), t.music.openStrings[string])}</span></p>
      <p className="ask-help" aria-live="polite">{notice}</p>
      <Fretboard signals={signals} string={string} onPick={listen ? undefined : pick} />
      <div className="row round-side">
        <button className="btn btn-line" onClick={() => next(true)}>{p.skip}</button>
        <button className="btn btn-line" onClick={() => cancel('')}>{t.common.stop}</button>
        {listen && <InputButton listening />}
      </div>
    </div>
  )
}
