import { useMemo, useRef, useState } from 'react'
import { LESSONS, stageOf, STAGES } from '../data/curriculum'
import type { Lesson, Stage } from '../data/types'
import { go, href } from '../router'
import { nextLesson } from '../state/progress'
import { useStore } from '../state/store'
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
  // Caminho em S: linhas alternam o sentido e cada patch sai um pouco do prumo.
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
              const state: PatchState = r?.status ?? (l.id === next ? 'proxima' : 'futura')
              return (
                <li key={l.id} style={{ left: pos[i].x, top: pos[i].y }}>
                  <button className="road-stop" onClick={() => onOpen(l)} aria-label={`${l.titulo}. ${{ feita: 'Aprendida', sabia: 'Já sabia', proxima: 'Próxima lição', futura: 'Falta aprender' }[state]}`}>
                    <Patch icon={l.icon} shape={l.patch} color={stage.cor} state={state} size={size} />
                    <span className="road-name">{l.titulo}</span>
                    {r?.status === 'feita' ? <Picks n={r.palhetas} size={15} /> : r ? <small>Já sabia</small> : null}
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
  return (
    <Sheet onClose={onClose} label={lesson.titulo}>
      <div className="lesson-sheet">
        <Patch icon={lesson.icon} shape={lesson.patch} color={stage.cor} state={record?.status ?? 'proxima'} size={132} />
        <h2>{lesson.titulo}</h2>
        <p>{lesson.resumo}. Leva uns {lesson.minutos} minutos.</p>
        {lesson.ensina && <p className="muted">Você sai sabendo {lesson.ensina.join(', ')}.</p>}
        <button className="btn btn-big" onClick={() => go('licao', lesson.id)}>{record?.status === 'feita' ? 'Refazer lição' : 'Começar lição'}</button>
        {record?.status !== 'feita' && (
          <button className="link" onClick={() => { toggle(lesson.id); if (!record) onClose() }}>{record ? 'Desmarcar: ainda não sei isso' : 'Já sei isso'}</button>
        )}
      </div>
    </Sheet>
  )
}

export function Tour() {
  const lessons = useStore((s) => s.lessons)
  const next = nextLesson({ lessons })
  const [open, setOpen] = useState<Lesson | null>(null)
  const cover = useMemo(() => lessonCover(next ?? LESSONS[LESSONS.length - 1]), [next])
  const learned = LESSONS.filter((l) => lessons[l.id]).length
  return (
    <div className="tour">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-guitar">
          <Guitar3D marks={cover.marks} frets={cover.frets} spot={cover.spot} guides={cover.marks.notes.length > 0} label="Sua guitarra, com os dedos da próxima lição" />
        </div>
        <div className="hero-text">
          <h1 id="hero-title">{next ? next.titulo : 'Turnê completa'}</h1>
          <p>{next ? `${next.resumo}. ${next.minutos} minutos.` : 'Você passou por todos os palcos. Agora é manter os acordes sem ferrugem.'}</p>
          {next ? <a className="btn btn-big" href={href('licao', next.id)}>Começar lição</a> : <a className="btn btn-big" href={href('treino')}>Ir para o treino</a>}
        </div>
      </section>
      <p className="tour-count">{learned} de {LESSONS.length} lições no colete, faltam {LESSONS.length - learned}.</p>
      {STAGES.map((s) => {
        const got = s.lessons.filter((l) => lessons[l.id]).length
        return (
          <section key={s.id} className="stage" style={{ ['--patch' as string]: s.cor }} aria-labelledby={`palco-${s.id}`}>
            <header className="stage-head" data-icon-host>
              <Icon name={s.icon} size={148} />
              <div>
                <h2 id={`palco-${s.id}`}>{s.nome}</h2>
                <p>{s.objetivo}</p>
                <p className="muted">{s.publico}. {got === s.lessons.length ? 'Palco conquistado.' : `${got} de ${s.lessons.length} aprendidas.`}</p>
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
