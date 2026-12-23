import { useEffect, useMemo, useState } from 'react'
import { tapTempo } from '../audio/metronome'
import { lessonById } from '../data/curriculum'
import { drillKey, exercise, EXERCISES, GROUPS, type Exercise } from '../data/exercises'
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
/** Chaves de histórico deste exercício, a treinada por último na frente. */
const recentKeys = (e: Exercise, drills: History) =>
  Object.keys(drills).filter((k) => k === e.id || k.startsWith(`${e.id}:`)).sort((a, b) => drills[b][drills[b].length - 1].at - drills[a][drills[a].length - 1].at)

const withVariant = (name: string, text: string) => (name ? `${name}: ${text[0].toLowerCase()}${text.slice(1)}` : text)

function ExerciseRow({ e }: { e: Exercise }) {
  const drills = useStore((s) => s.drills)
  const ready = useStore((s) => !e.after || !!s.lessons[e.after])
  const key = recentKeys(e, drills)[0]
  const list = drills[key] ?? EMPTY_LIST
  const variant = key?.slice(e.id.length + 1) ?? ''
  const name = e.variants?.find((v) => v.id === variant)?.name ?? variant.replace(' / ', ' e ')
  return (
    <li>
      <a href={href('practice', e.id)}>
        <Icon name={e.icon} size={64} />
        <span>
          <strong>{e.name}</strong>
          <small>{list.length ? withVariant(name, nextGoal(e.measure, list).text) : ready ? e.summary : `${e.summary}. A lição "${lessonById(e.after!)?.title}" ensina.`}</small>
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
  return (
    <div className="page practice">
      <header className="page-head">
        <h1>Setlist de hoje</h1>
        <p>{minutes === 0 ? `Sua meta é de ${save.goal} minutos. Comece pela primeira da lista.` : minutes >= save.goal ? `${minutes} minutos tocados. Meta do dia batida.` : `${minutes} de ${save.goal} minutos tocados.`}</p>
        <div className="meter meter-big"><i style={{ transform: `scaleX(${Math.min(1, minutes / save.goal)})` }} /></div>
      </header>
      <ol className="setlist">
        {list.map((i) => {
          const ok = done.includes(i.id)
          return (
            <li key={i.id} className={ok ? 'done' : i === next ? 'next' : ''}>
              <a href={href(...i.route)}>
                <Icon name={i.icon} size={68} loop={i === next} />
                <span><strong>{i.title}</strong><small>{i.text}</small></span>
                <em>{ok ? <><Glyph name="check" /><span className="sr">feito</span></> : `${i.minutes} min`}</em>
              </a>
            </li>
          )
        })}
      </ol>
      {rusty.length > 0 && (
        <section className="rusty">
          <Icon name="rust" size={72} />
          <div>
            <h2>Enferrujando</h2>
            <p>Faz tempo que você não toca {rusty.length > 1 ? 'estes acordes' : 'este acorde'}. Uma passada rápida resolve.</p>
            <div className="chips">{rusty.slice(0, 8).map((c) => <a key={c} href={href('chords', c)}>{c}</a>)}</div>
            <a className="btn" href={href('practice', 'cards', 'rust')}>Polir nas cartas</a>
          </div>
        </section>
      )}
      <WeakSpots max={3} />
      <section className="repertoire">
        <h2>Exercícios</h2>
        <p>Repita os mesmos e veja a marca subir. Cada um guarda o seu histórico.</p>
        <div className="repertoire-groups">
          {GROUPS.map((g) => (
            <div key={g.id}>
              <h3>{g.name}</h3>
              <ul className="setlist">{EXERCISES.filter((e) => e.group === g.id).map((e) => <ExerciseRow key={e.id} e={e} />)}</ul>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>Ferramentas</h2>
        <div className="tools">
          <a href={href('practice', 'tuner')}><Icon name="tuner" size={96} /><strong>Afinador</strong></a>
          <a href={href('practice', 'metronome')}><Icon name="metronome" size={96} /><strong>Metrônomo</strong></a>
          <a data-precisa="device" href={href('practice', 'amplifier')}><Icon name="amp" size={96} /><strong>Amplificador</strong></a>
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
  return (
    <div className="metronome">
      <div className="beats">{Array.from({ length: beats }, (_, i) => <i key={i} className={i === beat ? 'on' : ''} />)}</div>
      <p className="metronome-bpm"><strong>{bpm}</strong> batidas por minuto</p>
      <input type="range" min={40} max={220} value={bpm} onChange={(e) => setBpm(+e.target.value)} aria-label="Batidas por minuto" />
      <div className="row">
        <button className="btn btn-line" onClick={() => setBpm(Math.max(40, bpm - 5))}>Menos 5</button>
        <button className="btn" onClick={toggle}><Glyph name={on ? 'stop' : 'play'} /> {on ? 'Parar' : 'Tocar'}</button>
        <button className="btn btn-line" onClick={() => setBpm(Math.min(220, bpm + 5))}>Mais 5</button>
      </div>
      <div className="row">
        <div className="segmented" role="radiogroup" aria-label="Tempos por compasso">
          {[2, 3, 4, 6].map((n) => <button key={n} role="radio" aria-checked={beats === n} onClick={() => setBeats(n)}>{n} tempos</button>)}
        </div>
        <button className="link" onClick={tap}>Bater o andamento</button>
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
          <label key={k}>{k === 0 ? 'De' : 'Para'}
            <select value={pair[k]} onChange={(add) => { setPair((p) => (k === 0 ? [add.target.value, p[1]] : [p[0], add.target.value])); setRound((r) => r + 1) }}>
              {[...new Set([...Object.keys(chords), ...pair, ...all])].map((c) => <option key={c} disabled={c === pair[1 - k]}>{c}</option>)}
            </select>
          </label>
        ))}
      </div>
      <ChangeDrill key={round} pair={pair} goal={30} tip={e.tip} onDone={() => { check('change'); onLeave() }} />
      <h2>Evolução de {pair[0]} e {pair[1]}</h2>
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
        // "Quase lá" não é uma porcentagem: só entra no histórico o que o app contou.
        if (how.mode !== 'free' && how.hits) saveRound({ v: Math.round((100 * how.hits[0]) / how.hits[1]), judgedBy: how.mode, hits: how.hits, detail: { bpm: how.bpm } }, false)
        finishSong(score)
        check(e.id)
        onLeave()
      }} />
      <h2>Sua evolução</h2>
      <p className="muted">Entram aqui as vezes em que o app avaliou: batendo no ritmo ou ouvindo a guitarra.</p>
      <Evolution list={list} measure={e.measure} />
    </>
  )
}

/** Tela de um exercício: cabeçalho, escolha da variante e o tipo certo de treino. */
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
    <label className="variant">{e.label}
      <select value={variant} onChange={(add) => setVariant(add.target.value)}>
        {e.variants.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
      </select>
    </label>
  ) : (
    <div className="segmented" role="radiogroup" aria-label="Versão do exercício">
      {e.variants.map((v) => <button key={v.id} role="radio" aria-checked={variant === v.id} onClick={() => setVariant(v.id)}>{v.name}</button>)}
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

const TOOLS: Record<string, string> = { tuner: 'Afinador', metronome: 'Metrônomo', amplifier: 'Amplificador' }

export function PracticeTool({ tool, args }: { tool: string; args: string[] }) {
  usePracticeClock()
  const check = useStore((s) => s.checkSetlist)
  const e = exercise(tool)
  return (
    <div className="page page-tool">
      <header className="tool-head">
        <a className="round" href={href('practice')} aria-label="Voltar para o treino"><Glyph name="back" /></a>
        <h1>{e?.name ?? TOOLS[tool] ?? 'Treino'}</h1>
      </header>
      {tool === 'tuner' && (
        <Tuner onAllTuned={() => check('tune')} onLeave={() => go('practice')} skip={{ text: 'Já está afinada', act: () => { check('tune'); go('practice') } }} finish={{ text: 'Voltar ao treino', act: () => go('practice') }} />
      )}
      {tool === 'metronome' && <Metronome />}
      {tool === 'amplifier' && <div className="lesson-single"><Icon name="amp" size={110} loop /><p>Ligue a guitarra no computador e toque à vontade.</p><Amp pedalboard /><InputButton listening={false} /></div>}
      {e && <ExercisePage e={e} args={args} />}
      {!e && !TOOLS[tool] && <><p>Não achei este exercício.</p><a className="btn self-center" href={href('practice')}>Voltar para o treino</a></>}
    </div>
  )
}
