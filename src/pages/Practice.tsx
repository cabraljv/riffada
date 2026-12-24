import { useEffect, useMemo, useState } from 'react'
import { tapTempo } from '../audio/metronome'
import { drillKey, exercise, EXERCISES, GROUPS, type Exercise } from '../data/exercises'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { log } from '../log/log'
import { LIBRARY, voicingFor } from '../music/chords'
import { nextGoal } from '../music/history'
import { grooveChart, pairForToday } from '../rules/setlist'
import { go, href } from '../router'
import type { Attempt } from '../types/save'
import { dayKey } from '../rules/days'
import { rustyChords } from '../rules/memory'
import { getSave, useStore } from '../state/store'
import { Amp } from '../ui/Amp'
import { ChangeDrill, changeKey } from '../ui/ChangeDrill'
import * as content from '../ui/content'
import { Glyph } from '../ui/Glyph'
import { usePracticeClock } from '../ui/hooks'
import { useMetronome } from '../ui/useMetronome'
import { Icon } from '../ui/Icon'
import { InputButton } from '../ui/InputPicker'
import { Player } from '../ui/Player'
import { WeakSpots } from '../ui/WeakSpots'
import { ChordCards } from '../ui/practice/ChordCards'
import { LadderDrill } from '../ui/practice/LadderDrill'
import { Evolution, Sparkline } from '../ui/practice/Evolution'
import { NoteHunt } from '../ui/practice/NoteHunt'
import { useSaveRound } from '../ui/practice/round'
import { Tuner } from '../ui/Tuner'

const EMPTY_LIST: never[] = []
type History = Record<string, Attempt[]>
/** The history keys of this exercise, the last one practiced first. */
const recentKeys = (e: Exercise, drills: History) =>
  Object.keys(drills).filter((k) => k === e.id || k.startsWith(`${e.id}:`)).sort((a, b) => drills[b][drills[b].length - 1].at - drills[a][drills[a].length - 1].at)

/** The name of a version. The ones made of chords go by them: "Em G D C", or "C and G" for a change. */
function variantName(e: Exercise, id: string): string {
  const v = e.variants?.find((x) => x.id === id)
  if (v?.chords) return id.split('-').map(say.chord).join(' ')
  if (v && e.id === 'pentatonic') return t.practice.variants.pentatonic(id)
  if (v && (e.id === 'cards' || e.id === 'notes')) return t.practice.variants[e.id][id]
  return id.split(' / ').map(say.chord).join(` ${t.common.and} `)
}

function ExerciseRow({ e }: { e: Exercise }) {
  const drills = useStore((s) => s.drills)
  const ready = useStore((s) => !e.after || !!s.lessons[e.after])
  const key = recentKeys(e, drills)[0]
  const list = drills[key] ?? EMPTY_LIST
  const variant = key?.slice(e.id.length + 1) ?? ''
  const name = variantName(e, variant)
  const { name: title, summary } = t.practice.exercises[e.id]
  const p = t.practice.overview
  const goal = () => {
    const text = say.goal(nextGoal(e.measure, list))
    return name ? p.withVariant(name, text) : text
  }
  return (
    <li>
      <a href={href('practice', e.id)}>
        <Icon name={e.icon} size={64} />
        <span>
          <strong>{title}</strong>
          <small>{list.length ? goal() : ready ? summary : p.taughtBy(summary, content.lesson(e.after!).title)}</small>
        </span>
        <Sparkline list={list} />
      </a>
    </li>
  )
}

export function Practice() {
  const save = useStore()
  const plan = useStore((s) => s.planSetlist)
  const today = dayKey(Date.now())
  useEffect(() => plan(), [plan, today, save.setlist.plan])
  const list = (save.setlist.day === today && save.setlist.plan) || EMPTY_LIST
  const done = save.setlist.day === today ? save.setlist.done : []
  const rusty = rustyChords(save.chords, Date.now())
  const minutes = Math.floor((save.days[today] ?? 0) / 60)
  const next = list.find((i) => !done.includes(i.id))
  const p = t.practice.overview
  return (
    <div className="page practice">
      <header className="page-head">
        <h1>{p.title}</h1>
        <p>{p.progress(minutes, save.goal)}</p>
        <div className="meter meter-big"><i style={{ transform: `scaleX(${Math.min(1, minutes / save.goal)})` }} /></div>
      </header>
      <ol className="setlist">
        {list.map((i) => {
          const ok = done.includes(i.id)
          const { title, text } = content.setItem(i)
          return (
            <li key={i.id} className={ok ? 'done' : i === next ? 'next' : ''}>
              <a href={href(...i.route)}>
                <Icon name={i.icon} size={68} loop={i === next} />
                <span><strong>{title}</strong><small>{text}</small></span>
                <em>{ok ? <><Glyph name="check" /><span className="sr">{p.itemDone}</span></> : p.minutes(i.minutes)}</em>
              </a>
            </li>
          )
        })}
      </ol>
      {rusty.length > 0 && (
        <section className="rusty">
          <Icon name="rust" size={72} />
          <div>
            <h2>{p.rusty.title}</h2>
            <p>{p.rusty.text(rusty.length)}</p>
            <div className="chips">{rusty.slice(0, 8).map((c) => <a key={c} href={href('chords', c)}>{say.chord(c)}</a>)}</div>
            <a className="btn" href={href('practice', 'cards', 'rust')}>{p.rusty.polish}</a>
          </div>
        </section>
      )}
      <WeakSpots max={3} />
      <section className="repertoire">
        <h2>{p.exercises.title}</h2>
        <p>{p.exercises.text}</p>
        <div className="repertoire-groups">
          {GROUPS.map((g) => (
            <div key={g}>
              <h3>{t.practice.groups[g]}</h3>
              <ul className="setlist">{EXERCISES.filter((e) => e.group === g).map((e) => <ExerciseRow key={e.id} e={e} />)}</ul>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>{p.tools}</h2>
        <div className="tools">
          <a href={href('practice', 'tuner')}><Icon name="tuner" size={96} /><strong>{t.practice.tools.tuner}</strong></a>
          <a href={href('practice', 'metronome')}><Icon name="metronome" size={96} /><strong>{t.practice.tools.metronome}</strong></a>
          <a data-needs="device" href={href('practice', 'amplifier')}><Icon name="amp" size={96} /><strong>{t.practice.tools.amplifier}</strong></a>
        </div>
      </section>
    </div>
  )
}

function Metronome() {
  const [bpm, setBpm] = useState(80)
  const [beats, setBeats] = useState(4)
  const { on, toggle, beat } = useMetronome(bpm, beats)
  const [measure] = useState(tapTempo)
  const tap = () => {
    const v = measure()
    if (v) setBpm(Math.min(220, v))
  }
  const m = t.practice.metronome
  return (
    <div className="metronome">
      <div className="beats">{Array.from({ length: beats }, (_, i) => <i key={i} className={i === beat ? 'on' : ''} />)}</div>
      <p className="metronome-bpm"><strong>{bpm}</strong> {m.unit}</p>
      <input type="range" min={40} max={220} value={bpm} onChange={(e) => setBpm(+e.target.value)} aria-label={m.speed} />
      <div className="row">
        <button className="btn btn-line" onClick={() => setBpm(Math.max(40, bpm - 5))}>{m.slower}</button>
        <button className="btn" onClick={toggle}><Glyph name={on ? 'stop' : 'play'} /> {on ? t.common.stop : t.common.play}</button>
        <button className="btn btn-line" onClick={() => setBpm(Math.min(220, bpm + 5))}>{m.faster}</button>
      </div>
      <div className="row">
        <div className="segmented" role="radiogroup" aria-label={m.meter}>
          {[2, 3, 4, 6].map((n) => <button key={n} role="radio" aria-checked={beats === n} onClick={() => setBeats(n)}>{m.beats(n)}</button>)}
        </div>
        <button className="link" onClick={tap}>{m.tap}</button>
      </div>
    </div>
  )
}

function Changes({ e, args, onLeave }: { e: Exercise; args: string[]; onLeave: () => void }) {
  const chords = useStore((s) => s.chords)
  const check = useStore((s) => s.checkSetlist)
  const [pair, setPair] = useState<[string, string]>(() => (args.length === 2 ? [args[0], args[1]] : pairForToday(getSave(), Date.now())))
  const list = useStore((s) => s.drills[drillKey('changes', changeKey(...pair))]) ?? EMPTY_LIST
  const [round, setRound] = useState(0)
  const all = LIBRARY.flatMap((g) => g.chords)
  return (
    <>
      <div className="pair-pick">
        {[0, 1].map((k) => (
          <label key={k}>{k === 0 ? t.practice.changes.from : t.practice.changes.to}
            <select value={pair[k]} onChange={(ev) => { setPair((p) => (k === 0 ? [ev.target.value, p[1]] : [p[0], ev.target.value])); setRound((r) => r + 1) }}>
              {[...new Set([...Object.keys(chords), ...pair, ...all])].map((c) => <option key={c} value={c} disabled={c === pair[1 - k]}>{say.chord(c)}</option>)}
            </select>
          </label>
        ))}
      </div>
      <ChangeDrill key={round} pair={pair} goal={30} tip={t.practice.exercises.changes.tip} onDone={() => { check('change'); onLeave() }} />
      <h2>{t.practice.changes.progress(say.chord(pair[0]), say.chord(pair[1]))}</h2>
      <Evolution list={list} measure={e.measure} />
    </>
  )
}

function BandDrill({ e, onLeave }: { e: Exercise; onLeave: () => void }) {
  const groove = useMemo(() => grooveChart(Object.keys(getSave().chords)), [])
  const list = useStore((s) => s.drills[e.id]) ?? EMPTY_LIST
  const finishSong = useStore((s) => s.finishSong)
  const check = useStore((s) => s.checkSetlist)
  const saveRound = useSaveRound(e)
  return (
    <>
      <Player chart={groove} onDone={(score, how) => {
        // "Almost there" is not a percentage: only what the app counted goes into the history.
        if (how.mode !== 'free' && how.hits) saveRound({ v: Math.round((100 * how.hits[0]) / how.hits[1]), judgedBy: how.mode, hits: how.hits, detail: { bpm: how.bpm } }, false)
        finishSong(score)
        check(e.id)
        onLeave()
      }} />
      <h2>{t.practice.band.progress}</h2>
      <p className="muted">{t.practice.band.about}</p>
      <Evolution list={list} measure={e.measure} />
    </>
  )
}

/** The screen of an exercise: header, choice of version and the right kind of drill. */
function ExercisePage({ e, args }: { e: Exercise; args: string[] }) {
  const known = useStore((s) => s.chords)
  const [variant, setVariant] = useState(() => {
    if (e.variants?.some((v) => v.id === args[0])) return args[0]
    const last = recentKeys(e, getSave().drills)[0]?.slice(e.id.length + 1)
    return (e.variants?.some((v) => v.id === last) && last) || (e.variants?.find((v) => !v.chords || v.chords.every((c) => known[c])) ?? e.variants?.[0])?.id
  })
  const [focus] = useState(() => (args[0] === 'rust' ? rustyChords(getSave().chords, Date.now()) : args[0] === 'focus' ? args.slice(1).filter((c) => voicingFor(c)) : []))
  useEffect(() => {
    log.context({ exercise: e.id, ...(variant ? { variant } : {}) })
    return () => log.context({})
  }, [e.id, variant])
  const back = () => go('practice')
  const pick = e.variants && (e.type === 'ladder' ? (
    <label className="variant">{t.practice.variantLabel[e.id]}
      <select value={variant} onChange={(ev) => setVariant(ev.target.value)}>
        {e.variants.map((v) => <option key={v.id} value={v.id}>{variantName(e, v.id)}</option>)}
      </select>
    </label>
  ) : (
    <div className="segmented" role="radiogroup" aria-label={t.practice.tool.version}>
      {e.variants.map((v) => <button key={v.id} role="radio" aria-checked={variant === v.id} onClick={() => setVariant(v.id)}>{variantName(e, v.id)}</button>)}
    </div>
  ))
  const k = `${e.id}:${variant}`
  return (
    <>
      {pick && <div className="variant-pick">{pick}</div>}
      {e.type === 'ladder' && <LadderDrill key={k} e={e} variant={variant} onLeave={back} />}
      {e.type === 'cards' && <ChordCards key={k} e={e} variant={variant!} focus={focus} onLeave={back} />}
      {e.type === 'notes' && <NoteHunt key={k} e={e} variant={variant!} onLeave={back} />}
      {e.type === 'changes' && <Changes e={e} args={args} onLeave={back} />}
      {e.type === 'band' && <BandDrill e={e} onLeave={back} />}
    </>
  )
}

export function PracticeTool({ tool, args }: { tool: string; args: string[] }) {
  usePracticeClock()
  const check = useStore((s) => s.checkSetlist)
  const e = exercise(tool)
  const p = t.practice.tool
  const name = e ? t.practice.exercises[e.id].name : t.practice.tools[tool]
  return (
    <div className="page page-tool">
      <header className="tool-head">
        <a className="round" href={href('practice')} aria-label={p.back}><Glyph name="back" /></a>
        <h1>{name ?? p.title}</h1>
      </header>
      {tool === 'tuner' && (
        <Tuner onAllTuned={() => check('tune')} onLeave={() => go('practice')} skip={{ text: p.alreadyTuned, act: () => { check('tune'); go('practice') } }} finish={{ text: p.toPractice, act: () => go('practice') }} />
      )}
      {tool === 'metronome' && <Metronome />}
      {tool === 'amplifier' && <div className="lesson-single"><Icon name="amp" size={110} loop /><p>{p.amp}</p><Amp pedalboard /><InputButton listening={false} /></div>}
      {e && <ExercisePage e={e} args={args} />}
      {!name && <><p>{p.notFound}</p><a className="btn self-center" href={href('practice')}>{p.back}</a></>}
    </div>
  )
}
