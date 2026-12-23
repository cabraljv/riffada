import { useEffect, useRef, useState } from 'react'
import { engine } from '../../audio/engine'
import { chartOf, drillKey, type LadderExercise } from '../../data/exercises'
import { uniqueChords } from '../../music/chart'
import { BPM_MAX, BPM_MIN, misses, MAX_MISSES, wasClean, judgeOf, bestLap, newLadder, STEP, climb, type Ladder as Subida } from '../../music/ladder'
import { nextGoal, startingBpm, type Feat } from '../../music/history'
import { log } from '../../log/log'
import { useStore } from '../../state/store'
import { AmpButton } from '../Amp'
import { Glyph } from '../Glyph'
import { Stage } from '../hud/Stage'
import type { JudgedBy, Mode } from '../../types/mode'
import { InputButton } from '../InputPicker'
import { Picks } from '../Patch'
import { usePlayer } from '../usePlayer'
import { JudgePicker, RoundEnd, Prep } from './frame'
import { useSaveRound } from './round'

const EMPTY_LIST: never[] = []

/** Escada de velocidade: o mesmo trecho em loop, cada volta limpa sobe 5 bpm. */
export function LadderDrill({ e, variant, onLeave }: { e: LadderExercise; variant?: string; onLeave: () => void }) {
  const chart = chartOf(e, variant)
  const key = drillKey(e.id, variant)
  const mode = useStore((s) => s.judging)
  const cable = useStore((s) => s.cable)
  const list = useStore((s) => s.drills[key]) ?? EMPTY_LIST
  const saveRound = useSaveRound(e, variant)
  const practiced = useStore((s) => s.practiced)
  const check = useStore((s) => s.checkSetlist)
  const [phase, setPhase] = useState<'before' | 'rising' | 'end'>('before')
  const [startAt, setStartAt] = useState<number | null>(null)
  const [s, setS] = useState<Subida>(() => newLadder(e.measure.start))
  const [queue, setQueue] = useState(false)
  const [silent, setSilent] = useState(false)
  const [end, setEnd] = useState<{ v: number; judgedBy: JudgedBy; feat: Feat; fans: number; atTop: boolean; startAt?: [number, number] } | null>(null)
  const yes = useRef<HTMLButtonElement>(null)
  const rungs = useRef<HTMLOListElement>(null)

  const ceiling = mode === 'mic' ? e.hear : BPM_MAX
  const from = Math.min(ceiling, startAt ?? startingBpm(e.measure, list, mode))
  const go = () => {
    if (phase !== 'rising') return
    setSilent(false)
    setQueue(true)
  }
  const { hud, last: attempt, result, error, tap, start, setMode, setSpeed } = usePlayer(chart, { onPlay: go })
  const { playing, tally, c } = hud
  const speed = s.bpm / chart.bpm
  useEffect(() => setSpeed(speed), [speed]) // eslint-disable-line react-hooks/exhaustive-deps

  // Só larga depois que a velocidade nova chegou no player.
  useEffect(() => {
    if (!queue || c.speed !== speed) return
    setQueue(false)
    void start()
  }, [queue, c.speed, speed]) // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (x: Subida, atTop = false) => {
    const best = bestLap(x.laps)
    const judgedBy = judgeOf(x.laps)
    const tallied = best?.hits ?? x.laps[x.laps.length - 1].hits
    const r = saveRound({ v: best?.bpm ?? 0, judgedBy, ...(tallied ? { hits: tallied } : {}) })
    if (best) uniqueChords(chart).forEach((n) => practiced(n, true))
    check(e.id)
    if (best) engine.jingle('victory')
    setEnd({ v: best?.bpm ?? 0, judgedBy, ...r, atTop, startAt: tallied })
    setPhase('end')
  }
  const lap = (clear: boolean, judgedBy: Mode, tallied?: [number, number]) => {
    const next = climb(s, { clear, judgedBy, ...(tallied ? { hits: tallied } : {}) }, judgedBy === 'mic' ? e.hear : BPM_MAX)
    setS(next)
    if (next.over) finish(next, misses(next.laps) < MAX_MISSES)
    else setQueue(true)
  }

  // Fim de uma volta avaliada pelo app: ele mesmo decide e segue.
  useEffect(() => {
    if (!result || phase !== 'rising') return
    if (result.score === null) return void yes.current?.focus()
    if (result.silent) return setSilent(true)
    // Volta limpa é limpa mesmo: corda falhando não conta como certa aqui.
    const ok = tally.perfect + tally.good - tally.partial
    const all = tally.perfect + tally.good + tally.miss
    lap(wasClean(ok, all), mode, [ok, all])
  }, [result]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // Sem chaves, o que o scrollTo devolve viraria a limpeza do efeito.
    rungs.current?.scrollTo({ left: 1e5 })
  }, [s.laps.length])

  const begin = (bpm = from) => {
    setS(newLadder(bpm))
    setEnd(null)
    setSilent(false)
    setPhase('rising')
    setQueue(true)
  }
  const markLap = (clear: boolean) => {
    log.add({ type: 'self-rating', tid: attempt, target: 'lap', score: clear ? 1 : 0 })
    lap(clear, 'free')
  }
  const quit = () => {
    if (playing) c.toggle()
    setQueue(false)
    if (s.laps.length) finish(s)
    else setPhase('before')
  }

  if (phase === 'before' || (phase === 'end' && !end)) return (
    <Prep e={e} list={list} judgedBy={mode}>
      <JudgePicker judgedBy={mode} options={['mic', 'tap', 'free']} onChange={(j) => { setMode(j as Mode); setStartAt(null) }} />
      <div className="start-at">
        <div className="stepper" role="group" aria-label="Velocidade da primeira volta">
          <button onClick={() => setStartAt(Math.max(BPM_MIN, from - STEP))} disabled={from <= BPM_MIN} aria-label="Começar mais devagar"><Glyph name="minus" /></button>
          <span><strong>{from}</strong><small>bpm</small></span>
          <button onClick={() => setStartAt(Math.min(ceiling, from + STEP))} disabled={from >= ceiling} aria-label="Começar mais rápido"><Glyph name="plus" /></button>
        </div>
        <button className="btn btn-big" onClick={() => begin()}><Glyph name="play" /> Subir a escada</button>
      </div>
      <p className="muted">
        Cada volta limpa sobe {STEP} bpm, cada volta com erro desce {STEP}. No terceiro erro acaba.
        {mode === 'mic' && ' O app aceita um ou outro deslize por volta. Use som limpo na pedaleira: com distorção ele perde notas rápidas.'}
        {mode === 'tap' && ' Aqui só o ritmo é avaliado, não as notas.'}
        {mode === 'free' && ' Depois de cada volta, você diz se saiu limpa.'}
      </p>
    </Prep>
  )

  if (phase === 'end' && end) {
    const next = nextGoal(e.measure, list, end.judgedBy)
    return (
      <RoundEnd e={e} list={list} judgedBy={end.judgedBy} feat={end.feat} fans={end.fans}
        title={end.v ? `Limpo a ${end.v} bpm` : 'Nenhuma volta limpa desta vez'}
        text={<>
          {end.v ? (end.startAt ? `${end.startAt[0]} de ${end.startAt[1]} ${end.judgedBy === 'tap' ? 'batidas no tempo' : 'notas certas'} na volta mais rápida. ` : '') : 'Tudo bem. Comece mais devagar e suba aos poucos. '}
          {end.atTop && end.judgedBy === 'mic' ? `Daqui para cima as notas ficam juntas demais para o app separar. Para passar de ${e.hear}, use "Eu marco".` : end.v ? (next.v === end.v + STEP ? `Da próxima, busque ${next.v}.` : next.text) : ''}
        </>}>
        <div className="row">
          <button className="btn" autoFocus onClick={() => begin(Math.min(ceiling, startingBpm(e.measure, list, mode)))}><Glyph name="repeat" /> Subir de novo</button>
          <button className="btn btn-line" onClick={() => { setStartAt(null); setPhase('before') }}>Ajustar</button>
          <button className="btn btn-line" onClick={onLeave}>Voltar ao treino</button>
        </div>
      </RoundEnd>
    )
  }

  const last = s.laps[s.laps.length - 1]
  const ask = !!result && result.score === null
  const paused = !playing && !queue && !ask && (silent || !result)
  const says = silent ? (mode === 'mic' ? 'Não ouvi nenhuma nota, então esta volta não contou. Confira a entrada e o volume.' : 'Nenhuma batida chegou, então esta volta não contou.')
    : !last ? `Começando a ${s.bpm} bpm. Volta limpa sobe ${STEP}.`
    : `${last.clear ? 'Limpa' : 'Com erro'}${last.hits ? `, ${last.hits[0]} de ${last.hits[1]}` : ''}. Agora ${s.bpm} bpm.`
  return (
    <div className="ladder">
      <div className="ladder-head">
        <ol className="rungs" ref={rungs} aria-label="Voltas">
          {s.laps.map((v, i) => <li key={i} className={v.clear ? 'ok' : 'no'}><Glyph name={v.clear ? 'check' : 'close'} size={15} />{v.bpm}<span className="sr">{v.clear ? ' limpa' : ' com erro'}</span></li>)}
          <li key="now" className="now" aria-current="step">{s.bpm}</li>
        </ol>
        <span className="lives" title="Erros que ainda cabem"><Picks n={MAX_MISSES - misses(s.laps)} size={24} /></span>
      </div>
      <p className={`ladder-says ${last && !silent ? (last.clear ? 'ok' : 'no') : ''}`} aria-live="polite">{says}</p>
      <Stage canGuide={mode !== 'mic' || cable} input={<>{mode === 'mic' && <InputButton listening={playing} />}<AmpButton /></>}
        s={{ ...hud, c: { ...c, toggle: playing ? c.toggle : go, step: (d) => setS({ ...s, bpm: Math.min(ceiling, Math.max(BPM_MIN, s.bpm + d * STEP)) }), slowest: playing || s.bpm <= BPM_MIN, fastest: playing || s.bpm >= ceiling, loop: false, setLoop: () => {} } }} />
      {mode === 'tap' && playing && <button className="tap-pad" onPointerDown={tap}>Bata aqui no ritmo<span className="only-mouse">, ou use a barra de espaço</span></button>}
      {ask && (
        <div className="ladder-ask" role="group" aria-label={`A volta a ${s.bpm} bpm saiu limpa?`}>
          <h2>A volta a {s.bpm} saiu limpa?</h2>
          <div className="row">
            <button ref={yes} className="btn" onClick={() => markLap(true)}><Glyph name="check" /> Saiu limpa</button>
            <button className="btn btn-line" onClick={() => markLap(false)}><Glyph name="close" /> Teve erro</button>
          </div>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        {paused && <button className="btn" onClick={go}><Glyph name="play" /> Continuar a {s.bpm} bpm</button>}
        <button className="btn btn-line" onClick={quit}>{s.laps.length ? 'Encerrar e guardar' : 'Cancelar'}</button>
      </div>
    </div>
  )
}
