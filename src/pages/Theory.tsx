import { useEffect, useMemo, useRef, useState } from 'react'
import { effect, player } from '../audio/theory-sounds'
import { cardsOf, nextTheoryAfter, rng, round, theoryById, THEMES, THEORY, themeOf } from '../data/theory'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { DEGREES, FLATS, harmonicField, MAJOR_KEYS, mod12, pitch, SCALES, scalePitches, spellScale, type ScaleId } from '../music/scales'
import { log } from '../log/log'
import { go, href } from '../router'
import { useStore } from '../state/store'
import { Clock } from '../ui/Clock'
import * as content from '../ui/content'
import { Glyph } from '../ui/Glyph'
import { useLatest, usePracticeClock } from '../ui/hooks'
import { Icon } from '../ui/Icon'
import { Patch, Picks } from '../ui/Patch'
import { Piano } from '../ui/Piano'
import { Exercise } from '../ui/theory/Exercise'
import { Formula, Paragraph } from '../ui/theory/Formula'
import { DemoStage } from '../ui/theory/DemoStage'
import { toMarks, TonePicker, PlayButton, useTurn } from '../ui/theory/parts'
import { scaleOverRoot, Ruler } from '../ui/theory/Clocks'
import { playNote, usePlayingId } from '../ui/theory/playback'
import type { Reward } from '../rules/earnings'

function CardView({ c, id, goingBack, onNext, last }: { c: ReturnType<typeof cardsOf>[number]; id: string; goingBack: boolean; onNext: () => void; last: boolean }) {
  const x = t.theoryUi.lesson
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => player.stop, [])
  const onKey = useLatest((e: KeyboardEvent) => {
    // When a control has the focus, the key belongs to it.
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.('input, select, button, a')) return
    if (e.key === 'ArrowRight') return onNext()
    if (e.code !== 'Space') return
    e.preventDefault()
    if (player.state) player.stop()
    else box.current?.querySelector<HTMLElement>('.theory-demo .track')?.click()
  })
  useEffect(() => {
    const f = (e: KeyboardEvent) => onKey.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [onKey])
  return (
    <div ref={box} className={`lesson-split theory-card ${goingBack ? 'going-back' : ''}`}>
      <DemoStage c={c} id={id} />
      <div className="lesson-side">
        <h2>{c.title}</h2>
        {c.text.map((p) => <Paragraph key={p}>{p}</Paragraph>)}
        <button className="btn" onClick={onNext}>{last ? x.toExercises : t.common.continue}</button>
        <p className="muted shortcuts"><kbd>{x.shortcuts.space}</kbd> {x.shortcuts.plays} <kbd>→</kbd> {x.shortcuts.continues}</p>
      </div>
    </div>
  )
}

/** The picks land one by one along with the hits of the guitar. */
function EarnedPicks({ n }: { n: number }) {
  useEffect(() => {
    if (n) effect.end(n)
    return player.stop
  }, [n])
  return <div className="earned-picks"><Picks n={n} size={56} /></div>
}

const QUESTIONS = 8
/** A lesson: cards and then eight exercises. The `id` "mixed" draws from everything already seen. */
export function TheoryLessonPage({ id }: { id: string }) {
  usePracticeClock()
  const x = t.theoryUi.lesson
  const lesson = theoryById(id)
  const seen = useStore((s) => s.theory)
  const finish = useStore((s) => s.finishTheory)
  const check = useStore((s) => s.checkSetlist)
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9))
  const cards = useMemo(() => (lesson ? cardsOf(lesson) : []), [lesson])
  const [i, setI] = useState(0)
  const pool = useRef(THEORY.filter((l) => seen[l.id]))
  const questions = useMemo(() => round(lesson ? [lesson] : pool.current.length ? pool.current : [THEORY[0]], QUESTIONS, rng(seed)), [lesson, seed])
  const [right, setRight] = useState(0)
  const [inARow, setInARow] = useState(0)
  const [goingBack, setGoingBack] = useState(false)
  const [reward, setReward] = useState<Reward | null>(null)
  const total = cards.length + questions.length
  if (!lesson && id !== 'mixed') return <div className="lesson-single"><h2>{x.missing}</h2><a className="btn" href={href('theory')}>{x.backToTheory}</a></div>
  const again = () => {
    setSeed(seed + 1)
    setRight(0)
    setInARow(0)
    setReward(null)
    setI(cards.length)
  }
  if (reward) {
    const next = lesson && nextTheoryAfter(id, seen)
    return (
      <div className="finish">
        {lesson ? <Patch icon={lesson.icon} shape={lesson.patch} color={themeOf(id).color} state="done" size={200} sewing /> : <Icon name="clock" size={180} loop />}
        <h1>{right === questions.length ? x.flawless : x.score(right, questions.length)}</h1>
        <EarnedPicks n={reward.picks} />
        <p className="finish-fans">{t.common.fans(String(reward.fans))}</p>
        <div className="row">
          <button className="btn btn-line" onClick={again}>{x.another(QUESTIONS)}</button>
          {next ? <a className="btn" href={href('theory', next.id)}>{x.next(content.theoryLesson(next.id).title)}</a> : <a className="btn" href={href('theory')}>{x.seeTheory}</a>}
        </div>
      </div>
    )
  }
  const q = questions[i - cards.length]
  return (
    <div className="lesson">
      <h1 className="sr">{lesson ? content.theoryLesson(id).title : t.theoryUi.page.mixed}</h1>
      <header className="lesson-bar">
        <button className="round" onClick={() => { setGoingBack(true); if (i > 0 && i <= cards.length) setI(i - 1); else go('theory') }} aria-label={i > 0 && i <= cards.length ? x.previous : x.backToTheory}><Glyph name="back" /></button>
        <div className="stitches" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={i} aria-label={x.step(i + 1, total)}>
          {Array.from({ length: total }, (_, k) => <i key={k} className={k < i ? 'on' : k === i ? 'now' : ''} />)}
        </div>
        {inARow > 1 && <strong key={inARow} className="in-a-row" aria-label={x.inARow(inARow)}><Icon name="fire" size={34} />{inARow}</strong>}
        <button className="round" onClick={() => go('theory')} aria-label={x.leave}><Glyph name="close" /></button>
      </header>
      {i < cards.length
        ? <CardView key={i} c={cards[i]} id={`${id}:${i}`} goingBack={goingBack} last={i === cards.length - 1} onNext={() => { setGoingBack(false); setI(i + 1) }} />
        : <Exercise key={`${seed}-${i}`} q={q} inARow={inARow} onAnswer={(ok) => setInARow(ok ? inARow + 1 : 0)} last={i === total - 1} onNext={(ok, ms) => {
            log.add({ type: 'theory', lesson: q.skill.split('#')[0], skill: q.skill, format: q.t, question: q.question, right: ok, ms })
            const n = right + (ok ? 1 : 0)
            setRight(n)
            if (i + 1 < total) return setI(i + 1)
            check('theory')
            setReward(finish(lesson ? id : null, n / questions.length))
          }} />}
    </div>
  )
}

/** The lab: choose a root and a scale and see everything at once. */
export function ScaleLab() {
  useEffect(() => player.stop, [])
  const x = t.theoryUi.lab
  const [root, setRoot] = useState('C')
  const [rotation, turnBy] = useTurn()
  const [id, setId] = useState<ScaleId>('major')
  const playing = usePlayingId('lab')
  const names = spellScale(root, id)
  const pitches = scalePitches(pitch(root), id)
  const labels = Object.fromEntries(names.map((n, i) => [pitches[i], n]))
  const { steps } = SCALES[id]
  const { name, mood } = t.music.scales[id]
  const play = () => (playing ? player.stop() : player.play(scaleOverRoot('lab', pitch(root), id)))
  const seek = (r: string, d = mod12(pitch(r) - pitch(root))) => {
    player.stop()
    // By the shortest way around the clock.
    turnBy(d > 6 ? d - 12 : d)
    setRoot(r)
  }
  const turn = (d: number) => seek(FLATS[mod12(pitch(root) + d)], d)
  const roots = [...new Set([...MAJOR_KEYS, ...FLATS])]
  return (
    <div className="page lab">
      <header className="tool-head"><a className="round" href={href('theory')} aria-label={t.theoryUi.lesson.backToTheory}><Glyph name="back" /></a><h1>{t.theoryUi.page.lab}</h1></header>
      <div className="lab-pick">
        <label>{x.root}<select value={root} onChange={(e) => seek(e.target.value)}>{roots.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label>{x.scale}<select value={id} onChange={(e) => { player.stop(); setId(e.target.value as ScaleId) }}>{(Object.keys(SCALES) as ScaleId[]).map((k) => <option key={k} value={k}>{t.music.scales[k].name}</option>)}</select></label>
        <PlayButton id="lab" quiet={false} act={play}>{t.common.listen}</PlayButton>
        <TonePicker />
      </div>
      <div className="lab-grid">
        <div className="theory-demo">
          <div className="demo-body">
            <Clock marks={toMarks(pitches, pitch(root))} path={pitches} turn={rotation} draw lit={playing?.notes} onSound={playNote} label={x.onClock} />
            <div className="row"><button className="btn btn-line" onClick={() => turn(-1)}>{x.turnBack}</button><button className="btn btn-line" onClick={() => turn(1)}>{x.turnForward}</button></div>
            <p className="muted">{x.turning}</p>
          </div>
        </div>
        <div className="lab-side">
          <h2>{t.theoryUi.scaleOf(root, name)}</h2>
          <p>{mood}</p>
          <Ruler root={root} id={id} lit={playing?.notes} end={playing?.i === pitches.length} />
          <p className="formula"><Formula tex={`${steps.join(' + ')} = \\dest{${steps.reduce((a, b) => a + b)}}`} /></p>
          <Piano marks={toMarks(pitches, pitch(root))} labels={labels} lit={playing?.notes} onSound={playNote} label={x.onKeyboard} />
          {id === 'major' && <div className="field"><h3>{x.keyChords}</h3><ol>{harmonicField(root).map((c, i) => <li key={c}><small>{DEGREES[i]}</small><strong>{say.chord(c)}</strong></li>)}</ol></div>}
        </div>
      </div>
    </div>
  )
}

export function Theory() {
  const x = t.theoryUi.page
  const done = useStore((s) => s.theory)
  const next = THEORY.find((l) => !done[l.id])
  const count = THEORY.filter((l) => done[l.id]).length
  return (
    <div className="page">
      <header className="page-head with-icon">
        <Icon name="piano" size={120} playOnMount />
        <div>
          <h1>{x.title}</h1>
          <p>{x.intro}</p>
          <p className="muted">{x.done(count, THEORY.length)}</p>
        </div>
      </header>
      <div className="theory-top">
        {next && <a href={href('theory', next.id)}><Icon name={next.icon} size={92} loop /><span><small>{count ? t.common.continue : x.start}</small><strong>{content.theoryLesson(next.id).title}</strong><small>{content.theoryLesson(next.id).summary}</small></span></a>}
        <a href={href('theory', 'lab')}><Icon name="clock" size={92} /><span><strong>{x.lab}</strong><small>{x.labHint}</small></span></a>
        {count > 1 && <a href={href('theory', 'mixed')}><Icon name="bolt" size={92} /><span><strong>{x.mixed}</strong><small>{x.mixedHint}</small></span></a>}
      </div>
      {THEMES.map((theme) => (
        <section key={theme.id} className="theme" style={{ ['--patch' as string]: theme.color }}>
          <h2>{t.theory[theme.id].name}</h2>
          <p>{t.theory[theme.id].objective}</p>
          <ul>
            {theme.lessons.map((l) => (
              <li key={l.id}>
                <a href={href('theory', l.id)}>
                  <Patch icon={l.icon} shape={l.patch} color={theme.color} state={done[l.id] ? 'done' : l === next ? 'next' : 'future'} size={104} />
                  <span><strong>{content.theoryLesson(l.id).title}</strong><small>{content.theoryLesson(l.id).summary}</small>{done[l.id] && <Picks n={done[l.id].picks} size={15} />}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
