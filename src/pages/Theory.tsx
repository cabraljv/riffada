import { useEffect, useMemo, useRef, useState } from 'react'
import { efeito, tocador } from '../audio/teoria-sons'
import { nextTheoryAfter, rng, round, theoryById, THEMES, THEORY, themeOf, type Card } from '../data/teoria'
import { DEGREES, FLATS, harmonicField, MAJOR_KEYS, mod12, pitch, SCALES, scalePitches, spellScale, type ScaleId } from '../music/escalas'
import { log } from '../log/log'
import { go, href } from '../router'
import { useStore } from '../state/store'
import { Clock } from '../ui/Clock'
import { Glyph } from '../ui/Glyph'
import { useLatest, usePracticeClock } from '../ui/hooks'
import { Icon } from '../ui/Icon'
import { Patch, Picks } from '../ui/Patch'
import { Piano } from '../ui/Piano'
import { Exercicio } from '../ui/teoria/Exercicio'
import { Formula, Paragrafo } from '../ui/teoria/Formula'
import { Palco } from '../ui/teoria/Palco'
import { marcas, Timbre, Tocar, useGiro } from '../ui/teoria/partes'
import { escalaComChao, Regua } from '../ui/teoria/Relogios'
import { tocaNota, useTocando } from '../ui/teoria/toque'
import type { Reward } from '../regras/ganhos'

function CardView({ c, id, volta, onNext, last }: { c: Card; id: string; volta: boolean; onNext: () => void; last: boolean }) {
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => tocador.parar, [])
  const tecla = useLatest((e: KeyboardEvent) => {
    // Num controle em foco, a tecla é dele.
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.('input, select, button, a')) return
    if (e.key === 'ArrowRight') return onNext()
    if (e.code !== 'Space') return
    e.preventDefault()
    if (tocador.estado) tocador.parar()
    else caixa.current?.querySelector<HTMLElement>('.theory-demo .faixa')?.click()
  })
  useEffect(() => {
    const f = (e: KeyboardEvent) => tecla.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [tecla])
  return (
    <div ref={caixa} className={`lesson-split theory-card ${volta ? 'volta' : ''}`}>
      <Palco c={c} id={id} />
      <div className="lesson-side">
        <h2>{c.titulo}</h2>
        {c.texto.map((t) => <Paragrafo key={t}>{t}</Paragrafo>)}
        <button className="btn" onClick={onNext}>{last ? 'Ir para os exercícios' : 'Continuar'}</button>
        <p className="muted atalhos"><kbd>espaço</kbd> toca, <kbd>→</kbd> continua</p>
      </div>
    </div>
  )
}

/** As palhetas batem uma a uma junto com os golpes da guitarra. */
function Palhetas({ n }: { n: number }) {
  useEffect(() => {
    if (n) efeito.fim(n)
    return tocador.parar
  }, [n])
  return <div className="palhetas-fim"><Picks n={n} size={56} /></div>
}

const QUESTIONS = 8
/** Uma lição: cartões e depois oito exercícios. `id` "misto" sorteia de tudo que já foi visto. */
export function TheoryLessonPage({ id }: { id: string }) {
  usePracticeClock()
  const lesson = theoryById(id)
  const seen = useStore((s) => s.teoria)
  const finish = useStore((s) => s.finishTheory)
  const check = useStore((s) => s.checkSetlist)
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9))
  const cards = lesson?.cartoes ?? []
  const [i, setI] = useState(0)
  const pool = useRef(THEORY.filter((l) => seen[l.id]))
  const questions = useMemo(() => round(lesson ? [lesson] : pool.current.length ? pool.current : [THEORY[0]], QUESTIONS, rng(seed)), [lesson, seed])
  const [right, setRight] = useState(0)
  const [seguidas, setSeguidas] = useState(0)
  const [volta, setVolta] = useState(false)
  const [reward, setReward] = useState<Reward | null>(null)
  const total = cards.length + questions.length
  if (!lesson && id !== 'misto') return <div className="lesson-single"><h2>Essa lição não existe</h2><a className="btn" href={href('teoria')}>Voltar para a teoria</a></div>
  const again = () => {
    setSeed(seed + 1)
    setRight(0)
    setSeguidas(0)
    setReward(null)
    setI(cards.length)
  }
  if (reward) {
    const next = lesson && nextTheoryAfter(id, seen)
    return (
      <div className="finish">
        {lesson ? <Patch icon={lesson.icon} shape={lesson.patch} color={themeOf(id).cor} state="feita" size={200} sewing /> : <Icon name="relogio" size={180} loop />}
        <h1>{right === questions.length ? 'Nenhum erro' : `${right} de ${questions.length} certas`}</h1>
        <Palhetas n={reward.palhetas} />
        <p className="finish-fans">Mais {reward.fas} fãs.</p>
        <div className="row">
          <button className="btn btn-line" onClick={again}>Outras {QUESTIONS} perguntas</button>
          {next ? <a className="btn" href={href('teoria', next.id)}>Próxima: {next.titulo}</a> : <a className="btn" href={href('teoria')}>Ver a teoria</a>}
        </div>
      </div>
    )
  }
  const q = questions[i - cards.length]
  return (
    <div className="lesson">
      <h1 className="sr">{lesson?.titulo ?? 'Treino misto'}</h1>
      <header className="lesson-bar">
        <button className="round" onClick={() => { setVolta(true); if (i > 0 && i <= cards.length) setI(i - 1); else go('teoria') }} aria-label={i > 0 && i <= cards.length ? 'Passo anterior' : 'Voltar para a teoria'}><Glyph name="voltar" /></button>
        <div className="stitches" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={i} aria-label={`Passo ${i + 1} de ${total}`}>
          {Array.from({ length: total }, (_, k) => <i key={k} className={k < i ? 'on' : k === i ? 'now' : ''} />)}
        </div>
        {seguidas > 1 && <strong key={seguidas} className="seguidas" aria-label={`${seguidas} certas seguidas`}><Icon name="fogo" size={34} />{seguidas}</strong>}
        <button className="round" onClick={() => go('teoria')} aria-label="Sair da lição"><Glyph name="fechar" /></button>
      </header>
      {i < cards.length
        ? <CardView key={i} c={cards[i]} id={`${id}:${i}`} volta={volta} last={i === cards.length - 1} onNext={() => { setVolta(false); setI(i + 1) }} />
        : <Exercicio key={`${seed}-${i}`} q={q} seguidas={seguidas} onResposta={(ok) => setSeguidas(ok ? seguidas + 1 : 0)} last={i === total - 1} onNext={(ok, ms) => {
            log.ev({ tipo: 'teoria', licao: q.skill.split('#')[0], habilidade: q.skill, formato: q.t, pergunta: q.pergunta, certa: ok, ms })
            const n = right + (ok ? 1 : 0)
            setRight(n)
            if (i + 1 < total) return setI(i + 1)
            check('teoria')
            setReward(finish(lesson ? id : null, n / questions.length))
          }} />}
    </div>
  )
}

/** Laboratório: escolha tônica e escala e veja tudo ao mesmo tempo. */
export function ScaleLab() {
  useEffect(() => tocador.parar, [])
  const [root, setRoot] = useState('C')
  const [giro, gira] = useGiro()
  const [id, setId] = useState<ScaleId>('maior')
  const toque = useTocando('laboratorio')
  const names = spellScale(root, id)
  const pitches = scalePitches(pitch(root), id)
  const labels = Object.fromEntries(names.map((n, i) => [pitches[i], n]))
  const { passos, clima } = SCALES[id]
  const play = () => (toque ? tocador.parar() : tocador.tocar(escalaComChao('laboratorio', pitch(root), id)))
  const vai = (r: string, d = mod12(pitch(r) - pitch(root))) => {
    tocador.parar()
    // Pelo lado mais curto do relógio.
    gira(d > 6 ? d - 12 : d)
    setRoot(r)
  }
  const turn = (d: number) => vai(FLATS[mod12(pitch(root) + d)], d)
  const roots = [...new Set([...MAJOR_KEYS, ...FLATS])]
  return (
    <div className="page lab">
      <header className="tool-head"><a className="round" href={href('teoria')} aria-label="Voltar para a teoria"><Glyph name="voltar" /></a><h1>Laboratório de escalas</h1></header>
      <div className="lab-pick">
        <label>Tônica<select value={root} onChange={(e) => vai(e.target.value)}>{roots.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label>Escala<select value={id} onChange={(e) => { tocador.parar(); setId(e.target.value as ScaleId) }}>{Object.entries(SCALES).map(([k, s]) => <option key={k} value={k}>{s.nome}</option>)}</select></label>
        <Tocar id="laboratorio" fraco={false} faz={play}>Ouvir</Tocar>
        <Timbre />
      </div>
      <div className="lab-grid">
        <div className="theory-demo">
          <div className="demo-corpo">
            <Clock marks={marcas(pitches, pitch(root))} path={pitches} giro={giro} desenha aceso={toque?.notas} onSom={tocaNota} label="Escala no relógio" />
            <div className="row"><button className="btn btn-line" onClick={() => turn(-1)}>Girar −1</button><button className="btn btn-line" onClick={() => turn(1)}>Girar +1</button></div>
            <p className="muted">Girar é transpor: o desenho não muda, só a posição.</p>
          </div>
        </div>
        <div className="lab-side">
          <h2>{root} {SCALES[id].nome.toLowerCase()}</h2>
          <p>{clima}</p>
          <Regua root={root} id={id} aceso={toque?.notas} fim={toque?.i === pitches.length} />
          <p className="formula"><Formula tex={`${passos.join(' + ')} = \\dest{${passos.reduce((a, b) => a + b)}}`} /></p>
          <Piano marks={marcas(pitches, pitch(root))} labels={labels} aceso={toque?.notas} onSom={tocaNota} label="Escala no teclado" />
          {id === 'maior' && <div className="field"><h3>Campo harmônico</h3><ol>{harmonicField(root).map((c, i) => <li key={c}><small>{DEGREES[i]}</small><strong>{c}</strong></li>)}</ol></div>}
        </div>
      </div>
    </div>
  )
}

export function Theory() {
  const done = useStore((s) => s.teoria)
  const next = THEORY.find((l) => !done[l.id])
  const count = THEORY.filter((l) => done[l.id]).length
  return (
    <div className="page">
      <header className="page-head with-icon">
        <Icon name="piano" size={120} playOnMount />
        <div>
          <h1>Teoria</h1>
          <p>Notas, escalas e tons, com a matemática por trás. Vale para qualquer instrumento.</p>
          <p className="muted">{count} de {THEORY.length} lições feitas.</p>
        </div>
      </header>
      <div className="theory-top">
        {next && <a href={href('teoria', next.id)}><Icon name={next.icon} size={92} loop /><span><small>{count ? 'Continuar' : 'Começar'}</small><strong>{next.titulo}</strong><small>{next.resumo}</small></span></a>}
        <a href={href('teoria', 'laboratorio')}><Icon name="relogio" size={92} /><span><strong>Laboratório de escalas</strong><small>Gire, ouça e compare qualquer escala</small></span></a>
        {count > 1 && <a href={href('teoria', 'misto')}><Icon name="raio" size={92} /><span><strong>Treino misto</strong><small>Oito perguntas do que você já viu</small></span></a>}
      </div>
      {THEMES.map((t) => (
        <section key={t.id} className="theme" style={{ ['--patch' as string]: t.cor }}>
          <h2>{t.nome}</h2>
          <p>{t.objetivo}</p>
          <ul>
            {t.lessons.map((l) => (
              <li key={l.id}>
                <a href={href('teoria', l.id)}>
                  <Patch icon={l.icon} shape={l.patch} color={t.cor} state={done[l.id] ? 'feita' : l === next ? 'proxima' : 'futura'} size={104} />
                  <span><strong>{l.titulo}</strong><small>{l.resumo}</small>{done[l.id] && <Picks n={done[l.id].palhetas} size={15} />}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
