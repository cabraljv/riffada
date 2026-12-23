import { useEffect, useRef, useState } from 'react'
import { engine } from '../../audio/engine'
import { chartDe, chaveDe, type ExercicioEscada } from '../../data/exercicios'
import { uniqueChords } from '../../music/chart'
import { BPM_MAX, BPM_MIN, erros, ERROS, foiLimpa, juizDe, melhorVolta, novaEscada, PASSO, sobe, type Escada as Subida } from '../../music/escada'
import { alvo, largada, type Feito } from '../../music/evolucao'
import { log } from '../../log/log'
import { useStore } from '../../state/store'
import { BotaoAmpli } from '../Ampli'
import { Glyph } from '../Glyph'
import { Estrada } from '../hud/Estrada'
import type { Juiz, Mode } from '../../tipos/modo'
import { InputButton } from '../InputPicker'
import { Picks } from '../Patch'
import { useAvaliar } from '../useAvaliar'
import { usePlayer } from '../usePlayer'
import { Avaliador, Fim, Preparo } from './Moldura'
import { useGuardar } from './rodada'

const VAZIO: never[] = []

/** Escada de velocidade: o mesmo trecho em loop, cada volta limpa sobe 5 bpm. */
export function Escada({ e, variante, onSair }: { e: ExercicioEscada; variante?: string; onSair: () => void }) {
  const chart = chartDe(e, variante)
  const key = chaveDe(e.id, variante)
  const [mode] = useAvaliar('treino')
  const cable = useStore((s) => s.cabo)
  const list = useStore((s) => s.treinos[key]) ?? VAZIO
  const guardar = useGuardar(e, variante)
  const practiced = useStore((s) => s.practiced)
  const check = useStore((s) => s.checkSetlist)
  const [fase, setFase] = useState<'antes' | 'subindo' | 'fim'>('antes')
  const [de, setDe] = useState<number | null>(null)
  const [s, setS] = useState<Subida>(() => novaEscada(e.medida.inicio))
  const [queue, setQueue] = useState(false)
  const [mudo, setMudo] = useState(false)
  const [fim, setFim] = useState<{ v: number; juiz: Juiz; feito: Feito; fas: number; topo: boolean; de?: [number, number] } | null>(null)
  const yes = useRef<HTMLButtonElement>(null)
  const rungs = useRef<HTMLOListElement>(null)

  const teto = mode === 'mic' ? e.ouve : BPM_MAX
  const from = Math.min(teto, de ?? largada(e.medida, list, mode))
  const go = () => {
    if (fase !== 'subindo') return
    setMudo(false)
    setQueue(true)
  }
  const { hud, last: tentativa, result, error, tap, start, setMode, setSpeed } = usePlayer(chart, { onPlay: go, treino: true })
  const { playing, tally, c } = hud
  const speed = s.bpm / chart.bpm
  useEffect(() => setSpeed(speed), [speed]) // eslint-disable-line react-hooks/exhaustive-deps

  // Só larga depois que a velocidade nova chegou no player.
  useEffect(() => {
    if (!queue || c.speed !== speed) return
    setQueue(false)
    void start()
  }, [queue, c.speed, speed]) // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (x: Subida, topo = false) => {
    const best = melhorVolta(x.voltas)
    const juiz = juizDe(x.voltas)
    const conta = best?.de ?? x.voltas[x.voltas.length - 1].de
    const r = guardar({ v: best?.bpm ?? 0, juiz, ...(conta ? { de: conta } : {}) })
    if (best) uniqueChords(chart).forEach((n) => practiced(n, true))
    check(e.id)
    if (best) engine.jingle('vitoria')
    setFim({ v: best?.bpm ?? 0, juiz, ...r, topo, de: conta })
    setFase('fim')
  }
  const lap = (limpa: boolean, juiz: Mode, conta?: [number, number]) => {
    const next = sobe(s, { limpa, juiz, ...(conta ? { de: conta } : {}) }, juiz === 'mic' ? e.ouve : BPM_MAX)
    setS(next)
    if (next.fim) finish(next, erros(next.voltas) < ERROS)
    else setQueue(true)
  }

  // Fim de uma volta avaliada pelo app: ele mesmo decide e segue.
  useEffect(() => {
    if (!result || fase !== 'subindo') return
    if (result.score === null) return void yes.current?.focus()
    if (result.mudo) return setMudo(true)
    // Volta limpa é limpa mesmo: corda falhando não conta como certa aqui.
    const ok = tally.otimo + tally.bom - tally.parcial
    const all = tally.otimo + tally.bom + tally.erro
    lap(foiLimpa(ok, all), mode, [ok, all])
  }, [result]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // Sem chaves, o que o scrollTo devolve viraria a limpeza do efeito.
    rungs.current?.scrollTo({ left: 1e5 })
  }, [s.voltas.length])

  const begin = (bpm = from) => {
    setS(novaEscada(bpm))
    setFim(null)
    setMudo(false)
    setFase('subindo')
    setQueue(true)
  }
  const marca = (limpa: boolean) => {
    log.ev({ tipo: 'autoavaliacao', tid: tentativa, alvo: 'volta', nota: limpa ? 1 : 0 })
    lap(limpa, 'livre')
  }
  const quit = () => {
    if (playing) c.toggle()
    setQueue(false)
    if (s.voltas.length) finish(s)
    else setFase('antes')
  }

  if (fase === 'antes' || (fase === 'fim' && !fim)) return (
    <Preparo e={e} list={list} juiz={mode}>
      <Avaliador juiz={mode} opcoes={['mic', 'toque', 'livre']} onChange={(j) => { setMode(j as Mode); setDe(null) }} />
      <div className="start-at">
        <div className="stepper" role="group" aria-label="Velocidade da primeira volta">
          <button onClick={() => setDe(Math.max(BPM_MIN, from - PASSO))} disabled={from <= BPM_MIN} aria-label="Começar mais devagar"><Glyph name="menos" /></button>
          <span><strong>{from}</strong><small>bpm</small></span>
          <button onClick={() => setDe(Math.min(teto, from + PASSO))} disabled={from >= teto} aria-label="Começar mais rápido"><Glyph name="mais" /></button>
        </div>
        <button className="btn btn-big" onClick={() => begin()}><Glyph name="tocar" /> Subir a escada</button>
      </div>
      <p className="muted">
        Cada volta limpa sobe {PASSO} bpm, cada volta com erro desce {PASSO}. No terceiro erro acaba.
        {mode === 'mic' && ' O app aceita um ou outro deslize por volta. Use som limpo na pedaleira: com distorção ele perde notas rápidas.'}
        {mode === 'toque' && ' Aqui só o ritmo é avaliado, não as notas.'}
        {mode === 'livre' && ' Depois de cada volta, você diz se saiu limpa.'}
      </p>
    </Preparo>
  )

  if (fase === 'fim' && fim) {
    const next = alvo(e.medida, list, fim.juiz)
    return (
      <Fim e={e} list={list} juiz={fim.juiz} feito={fim.feito} fas={fim.fas}
        titulo={fim.v ? `Limpo a ${fim.v} bpm` : 'Nenhuma volta limpa desta vez'}
        texto={<>
          {fim.v ? (fim.de ? `${fim.de[0]} de ${fim.de[1]} ${fim.juiz === 'toque' ? 'batidas no tempo' : 'notas certas'} na volta mais rápida. ` : '') : 'Tudo bem. Comece mais devagar e suba aos poucos. '}
          {fim.topo && fim.juiz === 'mic' ? `Daqui para cima as notas ficam juntas demais para o app separar. Para passar de ${e.ouve}, use "Eu marco".` : fim.v ? (next.v === fim.v + PASSO ? `Da próxima, busque ${next.v}.` : next.texto) : ''}
        </>}>
        <div className="row">
          <button className="btn" autoFocus onClick={() => begin(Math.min(teto, largada(e.medida, list, mode)))}><Glyph name="repetir" /> Subir de novo</button>
          <button className="btn btn-line" onClick={() => { setDe(null); setFase('antes') }}>Ajustar</button>
          <button className="btn btn-line" onClick={onSair}>Voltar ao treino</button>
        </div>
      </Fim>
    )
  }

  const last = s.voltas[s.voltas.length - 1]
  const ask = !!result && result.score === null
  const paused = !playing && !queue && !ask && (mudo || !result)
  const says = mudo ? (mode === 'mic' ? 'Não ouvi nenhuma nota, então esta volta não contou. Confira a entrada e o volume.' : 'Nenhuma batida chegou, então esta volta não contou.')
    : !last ? `Começando a ${s.bpm} bpm. Volta limpa sobe ${PASSO}.`
    : `${last.limpa ? 'Limpa' : 'Com erro'}${last.de ? `, ${last.de[0]} de ${last.de[1]}` : ''}. Agora ${s.bpm} bpm.`
  return (
    <div className="ladder">
      <div className="ladder-head">
        <ol className="rungs" ref={rungs} aria-label="Voltas">
          {s.voltas.map((v, i) => <li key={i} className={v.limpa ? 'ok' : 'no'}><Glyph name={v.limpa ? 'certo' : 'fechar'} size={15} />{v.bpm}<span className="sr">{v.limpa ? ' limpa' : ' com erro'}</span></li>)}
          <li key="now" className="now" aria-current="step">{s.bpm}</li>
        </ol>
        <span className="lives" title="Erros que ainda cabem"><Picks n={ERROS - erros(s.voltas)} size={24} /></span>
      </div>
      {error ? <p className="ladder-says no" role="alert">{error}</p>
        : <p className={`ladder-says ${last && !mudo ? (last.limpa ? 'ok' : 'no') : ''}`} aria-live="polite">{says}</p>}
      <Estrada canGuide={mode !== 'mic' || cable} input={<>{mode === 'mic' && <InputButton listening={playing} />}<BotaoAmpli /></>}
        s={{ ...hud, c: { ...c, toggle: playing ? c.toggle : go, step: (d) => setS({ ...s, bpm: Math.min(teto, Math.max(BPM_MIN, s.bpm + d * PASSO)) }), slowest: playing || s.bpm <= BPM_MIN, fastest: playing || s.bpm >= teto, loop: false, setLoop: () => {} } }} />
      {mode === 'toque' && playing && <button className="tap-pad" onPointerDown={tap}>Bata aqui no ritmo<span className="only-mouse">, ou use a barra de espaço</span></button>}
      {ask && (
        <div className="ladder-ask" role="group" aria-label={`A volta a ${s.bpm} bpm saiu limpa?`}>
          <h2>A volta a {s.bpm} saiu limpa?</h2>
          <div className="row">
            <button ref={yes} className="btn" onClick={() => marca(true)}><Glyph name="certo" /> Saiu limpa</button>
            <button className="btn btn-line" onClick={() => marca(false)}><Glyph name="fechar" /> Teve erro</button>
          </div>
        </div>
      )}
      <div className="row">
        {paused && <button className="btn" onClick={go}><Glyph name="tocar" /> Continuar a {s.bpm} bpm</button>}
        <button className="btn btn-line" onClick={quit}>{s.voltas.length ? 'Encerrar e guardar' : 'Cancelar'}</button>
      </div>
    </div>
  )
}
