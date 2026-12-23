import { useEffect, useMemo, useRef, useState } from 'react'
import { engine } from '../audio/engine'
import { FIGURAS, nextTheoryAfter, rng, round, theoryById, THEMES, THEORY, themeOf, type Card, type Demo } from '../data/teoria'
import { DEGREES, FLATS, frequency, harmonicField, MAJOR_KEYS, mod12, pitch, SCALES, scalePitches, spellScale, type ScaleId } from '../music/escalas'
import { log } from '../log/log'
import { go, href } from '../router'
import { useStore, type Reward } from '../state/store'
import { Clock } from '../ui/Clock'
import { Corda } from '../ui/Corda'
import { Exercise, Listen } from '../ui/Exercise'
import { Figura } from '../ui/Figura'
import { Glyph } from '../ui/Glyph'
import { usePracticeClock } from '../ui/hooks'
import { Icon } from '../ui/Icon'
import { Patch, Picks } from '../ui/Patch'
import { Piano, type Mark } from '../ui/Piano'
import { Pulsos } from '../ui/Pulsos'

const marksOf = (list: number[], first?: number): Partial<Record<number, Mark>> => Object.fromEntries(list.map((p) => [p, p === first ? 'dado' : 'sel']))

/** Régua da escala: notas com o tamanho de cada passo entre elas. */
function Steps({ root, id }: { root: string; id: ScaleId }) {
  const names = spellScale(root, id)
  return (
    <div className="steps" aria-label={`${names.join(', ')}. Passos ${SCALES[id].passos.join(', ')}`} role="img">
      {names.map((n, i) => (
        <span key={i} style={{ flexGrow: SCALES[id].passos[i] }}><b>{n}</b><i>{SCALES[id].passos[i]}</i></span>
      ))}
      <span className="end"><b>{names[0]}</b></span>
    </div>
  )
}

/** Mexa no número de semitons e veja a frequência e a onda mudarem. */
function Wave() {
  const [n, setN] = useState(0)
  const f = frequency(n)
  const ratio = 2 ** (n / 12)
  const line = (k: number) => Array.from({ length: 181 }, (_, i) => `${i ? 'L' : 'M'}${i * 2} ${(50 - Math.sin((i / 180) * Math.PI * 2 * 3 * k) * 34).toFixed(1)}`).join('')
  return (
    <div className="wave">
      <svg viewBox="0 0 360 100" role="img" aria-label={`Onda de ${Math.round(f)} hertz sobre a de 440`}><path d={line(1)} className="base" /><path d={line(ratio)} /></svg>
      <p><strong>440 × 2<sup>{n}/12</sup> = {f.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} Hz</strong></p>
      <label>Semitons acima do Lá 440: {n}<input type="range" min={-12} max={12} value={n} onChange={(e) => { const v = +e.target.value; setN(v); engine.key(69 + v, { dur: 0.4 }) }} /></label>
    </div>
  )
}

function DemoView({ d }: { d: Demo }) {
  if (d.t === 'piano') return <Piano marks={marksOf(d.notas)} label="Notas em destaque no teclado" />
  if (d.t === 'relogio') return <Clock marks={marksOf(d.notas, d.notas[0])} path={d.ligar ? d.notas : []} closed label="Notas em destaque no relógio" />
  if (d.t === 'onda') return <Wave />
  if (d.t === 'corda') return <Corda />
  if (d.t === 'quadro') return <dl className="chord-table">{d.linhas.map((l) => <div key={l.nome}><dt>{l.nome}</dt>{l.acordes.map((a, i) => <dd key={i}>{a}</dd>)}</div>)}</dl>
  if (d.t === 'pulsos') return <Pulsos linhas={d.linhas} />
  if (d.t === 'passos') return <><Steps root={d.tonica} id={d.escala} /><Clock marks={marksOf(scalePitches(pitch(d.tonica), d.escala), pitch(d.tonica))} path={scalePitches(pitch(d.tonica), d.escala)} label="A escala no relógio" /></>
  return <ul className="figures">{FIGURAS.map((f) => <li key={f.nome}><Figura tempos={f.tempos} size={56} /><strong>{f.nome}</strong><span>{{ 0.5: '½', 0.25: '¼' }[f.tempos] ?? f.tempos} {f.tempos > 1 ? 'tempos' : 'tempo'}</span></li>)}</ul>
}

function CardView({ c, onNext, last }: { c: Card; onNext: () => void; last: boolean }) {
  return (
    <div className={`lesson-split theory-card ${c.demo ? '' : 'no-demo'}`}>
      {c.demo && <div className="theory-demo"><DemoView d={c.demo} /></div>}
      <div className="lesson-side">
        <h2>{c.titulo}</h2>
        {c.texto.map((t) => <p key={t}>{t}</p>)}
        {c.ouvir && <div className="row">{c.ouvir.map((o) => <Listen key={o.nome} clip={o.clip} passo={o.passo}>{o.nome}</Listen>)}</div>}
        <button className="btn" onClick={onNext}>{last ? 'Ir para os exercícios' : 'Continuar'}</button>
      </div>
    </div>
  )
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
  const [reward, setReward] = useState<Reward | null>(null)
  const total = cards.length + questions.length
  if (!lesson && id !== 'misto') return <div className="lesson-single"><h2>Essa lição não existe</h2><a className="btn" href={href('teoria')}>Voltar para a teoria</a></div>
  const again = () => {
    setSeed(seed + 1)
    setRight(0)
    setReward(null)
    setI(cards.length)
  }
  if (reward) {
    const next = lesson && nextTheoryAfter(id, seen)
    return (
      <div className="finish">
        {lesson ? <Patch icon={lesson.icon} shape={lesson.patch} color={themeOf(id).cor} state="feita" size={200} sewing /> : <Icon name="relogio" size={180} loop />}
        <h1>{right === questions.length ? 'Nenhum erro' : `${right} de ${questions.length} certas`}</h1>
        <Picks n={reward.palhetas} size={40} />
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
        <button className="round" onClick={() => (i > 0 && i <= cards.length ? setI(i - 1) : go('teoria'))} aria-label={i > 0 && i <= cards.length ? 'Passo anterior' : 'Voltar para a teoria'}><Glyph name="voltar" /></button>
        <div className="stitches" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={i} aria-label={`Passo ${i + 1} de ${total}`}>
          {Array.from({ length: total }, (_, k) => <i key={k} className={k < i ? 'on' : k === i ? 'now' : ''} />)}
        </div>
        <button className="round" onClick={() => go('teoria')} aria-label="Sair da lição"><Glyph name="fechar" /></button>
      </header>
      {i < cards.length
        ? <CardView key={i} c={cards[i]} last={i === cards.length - 1} onNext={() => setI(i + 1)} />
        : <Exercise key={`${seed}-${i}`} q={q} last={i === total - 1} onNext={(ok, ms) => {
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
  useEffect(() => () => engine.stopClip(), [])
  const [root, setRoot] = useState('C')
  const [id, setId] = useState<ScaleId>('maior')
  const names = spellScale(root, id)
  const pitches = scalePitches(pitch(root), id)
  const labels = Object.fromEntries(names.map((n, i) => [pitches[i], n]))
  const { passos, clima } = SCALES[id]
  const play = () => {
    let m = 48 + pitch(root) + (pitch(root) < 5 ? 12 : 0)
    engine.clip([[m], ...passos.map((s) => [(m += s)])], 0.3)
  }
  const turn = (d: number) => setRoot(FLATS[mod12(pitch(root) + d)])
  const roots = [...new Set([...MAJOR_KEYS, ...FLATS])]
  return (
    <div className="page lab">
      <header className="tool-head"><a className="round" href={href('teoria')} aria-label="Voltar para a teoria"><Glyph name="voltar" /></a><h1>Laboratório de escalas</h1></header>
      <div className="lab-pick">
        <label>Tônica<select value={root} onChange={(e) => setRoot(e.target.value)}>{roots.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label>Escala<select value={id} onChange={(e) => setId(e.target.value as ScaleId)}>{Object.entries(SCALES).map(([k, s]) => <option key={k} value={k}>{s.nome}</option>)}</select></label>
        <button className="btn" onClick={play}><Glyph name="som" /> Ouvir</button>
      </div>
      <div className="lab-grid">
        <div className="theory-demo">
          <Clock marks={marksOf(pitches, pitch(root))} path={pitches} label="Escala no relógio" />
          <div className="row"><button className="btn btn-line" onClick={() => turn(-1)}>Girar −1</button><button className="btn btn-line" onClick={() => turn(1)}>Girar +1</button></div>
          <p className="muted">Girar é transpor: o desenho não muda, só a posição.</p>
        </div>
        <div className="lab-side">
          <h2>{root} {SCALES[id].nome.toLowerCase()}</h2>
          <p>{clima}</p>
          <Steps root={root} id={id} />
          <p className="formula">{passos.join(' + ')} = {passos.reduce((a, b) => a + b)}</p>
          <Piano marks={marksOf(pitches, pitch(root))} labels={labels} label="Escala no teclado" />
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
