import { useEffect, useMemo, useState } from 'react'
import { tapTempo } from '../audio/metronome'
import { lessonById } from '../data/curriculum'
import { chaveDe, exercicio, EXERCICIOS, GRUPOS, type Exercicio } from '../data/exercicios'
import { log } from '../log/log'
import { LIBRARY, voicingFor } from '../music/chords'
import { alvo } from '../music/evolucao'
import { grooveChart, pairForToday } from '../regras/setlist'
import { go, href } from '../router'
import type { Tentativa } from '../tipos/salvo'
import { dayKey } from '../regras/dias'
import { rustyChords } from '../regras/memoria'
import { getSave, useStore } from '../state/store'
import { Ampli } from '../ui/Ampli'
import { ChangeDrill, changeKey } from '../ui/ChangeDrill'
import { Glyph } from '../ui/Glyph'
import { usePracticeClock } from '../ui/hooks'
import { useMetronome } from '../ui/useMetronome'
import { Icon } from '../ui/Icon'
import { InputButton } from '../ui/InputPicker'
import { Player } from '../ui/Player'
import { PontosFracos } from '../ui/PontosFracos'
import { Cartas } from '../ui/treino/Cartas'
import { Escada } from '../ui/treino/Escada'
import { Evolucao, Faisca } from '../ui/treino/Evolucao'
import { Notas } from '../ui/treino/Notas'
import { useGuardar } from '../ui/treino/rodada'
import { Tuner } from '../ui/Tuner'

const VAZIO: never[] = []
type Historico = Record<string, Tentativa[]>
/** Chaves de histórico deste exercício, a treinada por último na frente. */
const recentes = (e: Exercicio, treinos: Historico) =>
  Object.keys(treinos).filter((k) => k === e.id || k.startsWith(`${e.id}:`)).sort((a, b) => treinos[b][treinos[b].length - 1].em - treinos[a][treinos[a].length - 1].em)

const com = (nome: string, texto: string) => (nome ? `${nome}: ${texto[0].toLowerCase()}${texto.slice(1)}` : texto)

function ExerciseRow({ e }: { e: Exercicio }) {
  const treinos = useStore((s) => s.treinos)
  const ready = useStore((s) => !e.depois || !!s.lessons[e.depois])
  const key = recentes(e, treinos)[0]
  const list = treinos[key] ?? VAZIO
  const variante = key?.slice(e.id.length + 1) ?? ''
  const nome = e.variantes?.find((v) => v.id === variante)?.nome ?? variante.replace(' / ', ' e ')
  return (
    <li>
      <a href={href('treino', e.id)}>
        <Icon name={e.icon} size={64} />
        <span>
          <strong>{e.nome}</strong>
          <small>{list.length ? com(nome, alvo(e.medida, list).texto) : ready ? e.resumo : `${e.resumo}. A lição "${lessonById(e.depois!)?.titulo}" ensina.`}</small>
        </span>
        <Faisca list={list} />
      </a>
    </li>
  )
}

export function Practice() {
  const save = useStore()
  const plan = useStore((s) => s.planSetlist)
  const today = dayKey(Date.now())
  useEffect(() => plan(), [plan, today, save.setlist.plano])
  const list = (save.setlist.dia === today && save.setlist.plano) || VAZIO
  const done = save.setlist.dia === today ? save.setlist.feitos : []
  const rusty = rustyChords(save.chords, Date.now())
  const minutes = Math.floor((save.dias[today] ?? 0) / 60)
  const next = list.find((i) => !done.includes(i.id))
  return (
    <div className="page practice">
      <header className="page-head">
        <h1>Setlist de hoje</h1>
        <p>{minutes === 0 ? `Sua meta é de ${save.meta} minutos. Comece pela primeira da lista.` : minutes >= save.meta ? `${minutes} minutos tocados. Meta do dia batida.` : `${minutes} de ${save.meta} minutos tocados.`}</p>
        <div className="meter meter-big"><i style={{ transform: `scaleX(${Math.min(1, minutes / save.meta)})` }} /></div>
      </header>
      <ol className="setlist">
        {list.map((i) => {
          const ok = done.includes(i.id)
          return (
            <li key={i.id} className={ok ? 'done' : i === next ? 'next' : ''}>
              <a href={href(...i.rota)}>
                <Icon name={i.icon} size={68} loop={i === next} />
                <span><strong>{i.titulo}</strong><small>{i.texto}</small></span>
                <em>{ok ? <><Glyph name="certo" /><span className="sr">feito</span></> : `${i.minutos} min`}</em>
              </a>
            </li>
          )
        })}
      </ol>
      {rusty.length > 0 && (
        <section className="rusty">
          <Icon name="ferrugem" size={72} />
          <div>
            <h2>Enferrujando</h2>
            <p>Faz tempo que você não toca {rusty.length > 1 ? 'estes acordes' : 'este acorde'}. Uma passada rápida resolve.</p>
            <div className="chips">{rusty.slice(0, 8).map((c) => <a key={c} href={href('acordes', c)}>{c}</a>)}</div>
            <a className="btn" href={href('treino', 'cartas', 'ferrugem')}>Polir nas cartas</a>
          </div>
        </section>
      )}
      <PontosFracos max={3} />
      <section className="repertoire">
        <h2>Exercícios</h2>
        <p>Repita os mesmos e veja a marca subir. Cada um guarda o seu histórico.</p>
        <div className="repertoire-groups">
          {GRUPOS.map((g) => (
            <div key={g.id}>
              <h3>{g.nome}</h3>
              <ul className="setlist">{EXERCICIOS.filter((e) => e.grupo === g.id).map((e) => <ExerciseRow key={e.id} e={e} />)}</ul>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>Ferramentas</h2>
        <div className="tools">
          <a href={href('treino', 'afinador')}><Icon name="afinador" size={96} /><strong>Afinador</strong></a>
          <a href={href('treino', 'metronomo')}><Icon name="metronomo" size={96} /><strong>Metrônomo</strong></a>
          <a data-precisa="aparelho" href={href('treino', 'amplificador')}><Icon name="amp" size={96} /><strong>Amplificador</strong></a>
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
        <button className="btn" onClick={toggle}><Glyph name={on ? 'parar' : 'tocar'} /> {on ? 'Parar' : 'Tocar'}</button>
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

function Trocas({ e, args, onSair }: { e: Exercicio; args: string[]; onSair: () => void }) {
  const chords = useStore((s) => s.chords)
  const check = useStore((s) => s.checkSetlist)
  const [pair, setPair] = useState<[string, string]>(() => (args.length === 2 ? [args[0], args[1]] : pairForToday(getSave(), Date.now())))
  const list = useStore((s) => s.treinos[chaveDe('trocas', changeKey(...pair))]) ?? VAZIO
  const [round, setRound] = useState(0)
  const all = LIBRARY.flatMap((g) => g.acordes)
  return (
    <>
      <div className="pair-pick">
        {[0, 1].map((k) => (
          <label key={k}>{k === 0 ? 'De' : 'Para'}
            <select value={pair[k]} onChange={(ev) => { setPair((p) => (k === 0 ? [ev.target.value, p[1]] : [p[0], ev.target.value])); setRound((r) => r + 1) }}>
              {[...new Set([...Object.keys(chords), ...pair, ...all])].map((c) => <option key={c} disabled={c === pair[1 - k]}>{c}</option>)}
            </select>
          </label>
        ))}
      </div>
      <ChangeDrill key={round} pair={pair} goal={30} tip={e.dica} onDone={() => { check('troca'); onSair() }} />
      <h2>Evolução de {pair[0]} e {pair[1]}</h2>
      <Evolucao list={list} medida={e.medida} />
    </>
  )
}

function Banda({ e, onSair }: { e: Exercicio; onSair: () => void }) {
  const groove = useMemo(() => grooveChart(Object.keys(getSave().chords)), [])
  const list = useStore((s) => s.treinos[e.id]) ?? VAZIO
  const finishSong = useStore((s) => s.finishSong)
  const check = useStore((s) => s.checkSetlist)
  const guardar = useGuardar(e)
  return (
    <>
      <Player chart={groove} onDone={(score, como) => {
        // "Quase lá" não é uma porcentagem: só entra no histórico o que o app contou.
        if (como.mode !== 'livre' && como.de) guardar({ v: Math.round((100 * como.de[0]) / como.de[1]), juiz: como.mode, de: como.de, obs: `${como.bpm} bpm` }, false)
        finishSong(score)
        check(e.id)
        onSair()
      }} />
      <h2>Sua evolução</h2>
      <p className="muted">Entram aqui as vezes em que o app avaliou: batendo no ritmo ou ouvindo a guitarra.</p>
      <Evolucao list={list} medida={e.medida} />
    </>
  )
}

/** Tela de um exercício: cabeçalho, escolha da variante e o tipo certo de treino. */
function ExercisePage({ e, args }: { e: Exercicio; args: string[] }) {
  const known = useStore((s) => s.chords)
  const [variante, setVariante] = useState(() => {
    if (e.variantes?.some((v) => v.id === args[0])) return args[0]
    const last = recentes(e, getSave().treinos)[0]?.slice(e.id.length + 1)
    return (e.variantes?.some((v) => v.id === last) && last) || (e.variantes?.find((v) => !v.acordes || v.acordes.every((c) => known[c])) ?? e.variantes?.[0])?.id
  })
  const [foco] = useState(() => (args[0] === 'ferrugem' ? rustyChords(getSave().chords, Date.now()) : args[0] === 'foco' ? args.slice(1).filter((c) => voicingFor(c)) : []))
  useEffect(() => {
    log.contexto({ exercicio: e.id, ...(variante ? { variante } : {}) })
    return () => log.contexto({})
  }, [e.id, variante])
  const back = () => go('treino')
  const pick = e.variantes && (e.tipo === 'escada' ? (
    <label className="variant">{e.rotulo}
      <select value={variante} onChange={(ev) => setVariante(ev.target.value)}>
        {e.variantes.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
      </select>
    </label>
  ) : (
    <div className="segmented" role="radiogroup" aria-label="Versão do exercício">
      {e.variantes.map((v) => <button key={v.id} role="radio" aria-checked={variante === v.id} onClick={() => setVariante(v.id)}>{v.nome}</button>)}
    </div>
  ))
  const k = `${e.id}:${variante}`
  return (
    <>
      {pick && <div className="variant-pick">{pick}</div>}
      {e.tipo === 'escada' && <Escada key={k} e={e} variante={variante} onSair={back} />}
      {e.tipo === 'cartas' && <Cartas key={k} e={e} variante={variante!} foco={foco} onSair={back} />}
      {e.tipo === 'notas' && <Notas key={k} e={e} variante={variante!} onSair={back} />}
      {e.tipo === 'trocas' && <Trocas e={e} args={args} onSair={back} />}
      {e.tipo === 'banda' && <Banda e={e} onSair={back} />}
    </>
  )
}

const FERRAMENTAS: Record<string, string> = { afinador: 'Afinador', metronomo: 'Metrônomo', amplificador: 'Amplificador' }

export function PracticeTool({ tool, args }: { tool: string; args: string[] }) {
  usePracticeClock()
  const check = useStore((s) => s.checkSetlist)
  const e = exercicio(tool)
  return (
    <div className="page page-tool">
      <header className="tool-head">
        <a className="round" href={href('treino')} aria-label="Voltar para o treino"><Glyph name="voltar" /></a>
        <h1>{e?.nome ?? FERRAMENTAS[tool] ?? 'Treino'}</h1>
      </header>
      {tool === 'afinador' && (
        <Tuner onAllTuned={() => check('afinar')} onSair={() => go('treino')} pular={{ texto: 'Já está afinada', faz: () => { check('afinar'); go('treino') } }} fim={{ texto: 'Voltar ao treino', faz: () => go('treino') }} />
      )}
      {tool === 'metronomo' && <Metronome />}
      {tool === 'amplificador' && <div className="lesson-single"><Icon name="amp" size={110} loop /><p>Ligue a guitarra no computador e toque à vontade.</p><Ampli pedaleira /><InputButton listening={false} /></div>}
      {e && <ExercisePage e={e} args={args} />}
      {!e && !FERRAMENTAS[tool] && <><p>Não achei este exercício.</p><a className="btn self-center" href={href('treino')}>Voltar para o treino</a></>}
    </div>
  )
}
