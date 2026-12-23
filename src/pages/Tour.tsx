import { useMemo, useRef, useState } from 'react'
import { LESSONS, nextLesson, stageOf, STAGES } from '../data/curriculum'
import type { Lesson, Stage } from '../data/types'
import { go, href } from '../router'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { useStore } from '../state/store'
import * as content from '../ui/content'
import { useWidth } from '../ui/hooks'
import { Guitar3D } from '../ui/Guitar3D'
import { Icon } from '../ui/Icon'
import { lessonCover } from '../ui/lesson-view'
import { Patch, Picks, type PatchState } from '../ui/Patch'
import { Sheet } from '../ui/Sheet'

function Road({ stage, next, onOpen }: { stage: Stage; next?: string; onOpen: (l: Lesson) => void }) {
  const done = useStore((s) => s.lessons)
  const box = useRef<HTMLDivElement>(null)
  const w = useWidth(box)
  const n = stage.lessons.length
  const cols = w < 520 ? 2 : w < 820 ? 3 : 4
  const rowH = w < 520 ? 150 : 206
  const size = w < 520 ? 108 : 122
  // An S-shaped road: rows alternate direction and each patch sits a little off the line.
  const pos = stage.lessons.map((_, i) => {
    if (cols === 2) return { x: w * (i % 2 ? 0.72 : 0.28), y: 62 + i * (rowH * 0.62) }
    const row = Math.floor(i / cols)
    const inRow = i % cols
    const c = row % 2 ? cols - 1 - inRow : inRow
    return { x: (w * (c + 0.5)) / cols, y: 74 + row * rowH + (inRow % 2 ? 26 : 0) }
  })
  const height = (pos[n - 1]?.y ?? 0) + size / 2 + 88
  const segment = (i: number) => {
    const [a, b] = [pos[i], pos[i + 1]]
    const turn = cols > 2 && Math.floor(i / cols) !== Math.floor((i + 1) / cols)
    const side = a.x > w / 2 ? 1 : -1
    return turn
      ? `M${a.x} ${a.y}C${a.x + side * w * 0.13} ${a.y + 40} ${b.x + side * w * 0.13} ${b.y - 40} ${b.x} ${b.y}`
      : `M${a.x} ${a.y}C${(a.x + b.x) / 2} ${a.y} ${(a.x + b.x) / 2} ${b.y} ${b.x} ${b.y}`
  }
  return (
    <div className="road" ref={box} style={{ height: w ? height : 400 }}>
      {w > 0 && (
        <>
          <svg className="road-thread" width={w} height={height} aria-hidden>
            {pos.slice(1).map((_, i) => <path key={i} d={segment(i)} className={done[stage.lessons[i].id] ? 'sewn' : ''} />)}
          </svg>
          <ol>
            {stage.lessons.map((l, i) => {
              const r = done[l.id]
              const state: PatchState = r?.status ?? (l.id === next ? 'next' : 'future')
              const { title } = content.lesson(l.id)
              return (
                <li key={l.id} style={{ left: pos[i].x, top: pos[i].y }}>
                  <button className="road-stop" onClick={() => onOpen(l)} aria-label={`${title}. ${t.home.tour.states[state]}`}>
                    <Patch icon={l.icon} shape={l.patch} color={stage.color} state={state} size={size} />
                    <span className="road-name">{title}</span>
                    {r?.status === 'done' ? <Picks n={r.picks} size={15} /> : r ? <small>{t.home.tour.states.known}</small> : null}
                  </button>
                </li>
              )
            })}
          </ol>
        </>
      )}
    </div>
  )
}

function LessonSheet({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const record = useStore((s) => s.lessons[lesson.id])
  const toggle = useStore((s) => s.toggleKnown)
  const stage = stageOf(lesson.id)
  const { title, summary } = content.lesson(lesson.id)
  const x = t.home.tour
  return (
    <Sheet onClose={onClose} label={title}>
      <div className="lesson-sheet">
        <Patch icon={lesson.icon} shape={lesson.patch} color={stage.color} state={record?.status ?? 'next'} size={132} />
        <h2>{title}</h2>
        <p>{x.lesson(summary, lesson.minutes)}</p>
        {lesson.teaches && <p className="muted">{x.teaches(lesson.teaches.map(say.chord))}</p>}
        <button className="btn btn-big" onClick={() => go('lesson', lesson.id)}>{record?.status === 'done' ? x.redo : x.start}</button>
        {record?.status !== 'done' && (
          <button className="link" onClick={() => { toggle(lesson.id); if (!record) onClose() }}>{record ? x.unknow : x.know}</button>
        )}
      </div>
    </Sheet>
  )
}

export function Tour() {
  const lessons = useStore((s) => s.lessons)
  const next = nextLesson(lessons)
  const [open, setOpen] = useState<Lesson | null>(null)
  const cover = useMemo(() => lessonCover(next ?? LESSONS[LESSONS.length - 1]), [next])
  const learned = LESSONS.filter((l) => lessons[l.id]).length
  const x = t.home.tour
  const words = next && content.lesson(next.id)
  return (
    <div className="tour">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-guitar">
          <Guitar3D marks={cover.marks} frets={cover.frets} spot={cover.spot} guides={cover.marks.notes.length > 0} label={x.guitar} />
        </div>
        <div className="hero-text">
          <h1 id="hero-title">{words ? words.title : x.completed}</h1>
          <p>{words ? x.next(words.summary, next.minutes) : x.completedText}</p>
          {next ? <a className="btn btn-big" href={href('lesson', next.id)}>{x.start}</a> : <a className="btn btn-big" href={href('practice')}>{x.toPractice}</a>}
        </div>
      </section>
      <p className="tour-count">{x.count(learned, LESSONS.length)}</p>
      {STAGES.map((s) => {
        const got = s.lessons.filter((l) => lessons[l.id]).length
        const { name, objective, crowd } = t.lessons[s.id]
        return (
          <section key={s.id} className="stage" style={{ ['--patch' as string]: s.color }} aria-labelledby={`stage-${s.id}`}>
            <header className="stage-head" data-icon-host>
              <Icon name={s.icon} size={148} />
              <div>
                <h2 id={`stage-${s.id}`}>{name}</h2>
                <p>{objective}</p>
                <p className="muted">{x.crowd(crowd, got, s.lessons.length)}</p>
              </div>
            </header>
            <Road stage={s} next={next?.id} onOpen={setOpen} />
          </section>
        )
      })}
      {open && <LessonSheet lesson={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
