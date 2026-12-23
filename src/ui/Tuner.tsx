import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { TunerEar, type Reading } from '../audio/tuner-ear'
import { engine } from '../audio/engine'
import { tuningName, STANDARD, type Tuning } from '../music/tuning'
import { noteName, spokenNote, STRING_SPOKEN, stringNumber, TUNING } from '../music/theory'
import { log } from '../log/log'
import { visibleTime } from '../log/visible-time'
import { recordTuned } from '../state/tuning'
import { useStore } from '../state/store'
import { Headstock, type HeadstockHandle } from './tuner/Headstock'
import { Glyph } from './Glyph'
import { useLatest, useWakeLock } from './hooks'
import { InputButton } from './InputPicker'
import { FullscreenButton } from './fullscreen'
import { useListen } from './useListen'

type Action = { text: string; act: () => void }
type Props = {
  onAllTuned?: () => void
  onLeave?: () => void
  skip: Action
  finish: Action
  strings?: Tuning
  /** Só conferir as seis cordas, afinando a que estiver fora. */
  checkOnly?: boolean
}

/** "Mi grave" só existe na afinação padrão; fora dela vale o nome da nota. */
const stringName = (strings: Tuning, i: number) => (strings[i] === TUNING[i] ? STRING_SPOKEN[i] : spokenNote(strings[i]))

/** O que fazer agora, em uma linha grande e uma pequena. */
function prompt(l: Reading, changes: boolean, strings: Tuning, checkOnly: boolean): [string, string] {
  const note = stringName(strings, l.string)
  const name = `${stringNumber(l.string)}ª corda`
  if (l.phase === 'ready') return ['Guitarra afinada', 'As seis cordas estão no lugar.']
  if (changes) return ['Não chega som', 'Confira o volume da guitarra, o cabo e a entrada escolhida.']
  if (l.passed) return ['Afinada', `${name} pronta. A próxima já vem.`]
  if (l.ready !== null) return [`A ${stringNumber(l.ready)}ª já está pronta`, `Agora toque a ${name}, ${note}.`]
  if (l.cents === null) {
    if (l.phase === 'check') return [l.meter ? `Acerte a ${name}` : checkOnly ? `Toque a ${name}` : `Confira: toque a ${name}`, l.meter ? (checkOnly ? 'Ela está fora do lugar.' : 'Ela saiu do lugar enquanto você afinava as outras.') : checkOnly ? 'Solta, uma corda por vez. Se alguma estiver fora, o medidor aparece.' : 'Afinar uma corda mexe nas outras. Toque as que faltam, uma por vez.']
    return [`Toque a ${name}`, `${note}, solta`]
  }
  if (Math.abs(l.cents) > 250) return [`Esta é a ${name}?`, l.cents < 0 ? 'O som está muito grave. Se for ela, aperte bastante.' : 'O som está muito agudo. Se for ela, solte bastante.']
  if (l.inTune || !l.meter) return ['Segure', `${name}, ${note}`]
  return l.cents < 0 ? ['Aperte a tarraxa', 'A corda está baixa.'] : ['Solte a tarraxa', 'A corda está alta.']
}

/**
 * Afinador guiado, no jeito do Rocksmith: começa a ouvir sozinho, prende numa corda por vez, passa quando a nota
 * firma e no fim confere as seis.
 */
export function Tuner({ onAllTuned, onLeave, skip, finish, strings = STANDARD, checkOnly = false }: Props) {
  const [tuner] = useState(() => new TunerEar(strings, checkOnly))
  /** "Afinar de novo" deixa de ser só uma conferência. */
  const [onlyCheck, setOnlyCheck] = useState(checkOnly)
  const [l, setL] = useState<Reading>(() => tuner.state)
  const [error, setError] = useState('')
  const [changes, setMute] = useState(false)
  const [attempt, setTurn] = useState(0)
  const [awake, setAwake] = useState(true)
  const headstock = useRef<HeadstockHandle>(null)
  const cable = useStore((s) => s.cable)
  const device = useStore((s) => s.input)

  useEffect(() => {
    const t0 = visibleTime()
    return () => log.add({ type: 'tool', name: 'tuner', ms: visibleTime() - t0 })
  }, [])

  // Outra entrada, ou outra tentativa, começa a contar o silêncio do zero.
  const silence = useRef({ sound: 0, since: 0 })
  useEffect(() => {
    silence.current = { sound: 0, since: 0 }
    setError('')
    setMute(false)
  }, [attempt, device])
  const isOpen = useListen(true, (f) => {
    const s = silence.current
    s.since ||= f.at
    if (f.level > 0.0012) s.sound = f.at
    setMute(f.at - Math.max(s.sound, s.since) > 7)
    headstock.current?.sound(Math.min(1, Math.sqrt(f.level) * 3))
    const before = tuner.state
    const n = tuner.hear(f)
    if (n.phase !== before.phase || n.string !== before.string || n.cents !== before.cents || n.sounding !== before.sounding || n.held !== before.held || n.meter !== before.meter || n.passed !== before.passed || n.ready !== before.ready) setL(n)
    // Pelo microfone o app ouviria o próprio sinal.
    if (cable && n.passed && !before.passed) engine.jingle('hit')
    if (n.phase === 'ready' && before.phase !== 'ready') {
      if (cable) engine.jingle('hit')
      recordTuned(strings)
      onAllTuned?.()
    }
  }, setError, { input: device, attempt })
  // Aberta sem clique, a entrada fica muda até a pessoa tocar na tela.
  useLayoutEffect(() => {
    if (!isOpen) return
    const ve = () => setAwake(engine.ctx?.state === 'running')
    ve()
    engine.ctx?.addEventListener('statechange', ve)
    return () => engine.ctx?.removeEventListener('statechange', ve)
  }, [isOpen])

  const input = error ? 'error' : !isOpen ? 'opening' : awake ? 'listening' : 'asleep'
  useWakeLock(input === 'listening')

  const pick = (string: number) => {
    tuner.pick((string + 6) % 6)
    setOnlyCheck(false)
    setL(tuner.state)
  }
  const listen = () => {
    if (!cable) tuner.ignoreUntil(engine.start().currentTime + 2.6)
    engine.pluck(l.string, strings[l.string] - TUNING[l.string], { tone: 'clean', vel: 0.8, dur: 2 })
    setL(tuner.state)
  }
  const keysRef = useLatest((e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, select, textarea, dialog')) return
    if (e.key === 'ArrowRight') pick(l.string + 1)
    else if (e.key === 'ArrowLeft') pick(l.string - 1)
    else if (e.key === 'Escape') onLeave?.()
    else if (e.code === 'Space' && !(e.target as HTMLElement).closest('button, a')) {
      e.preventDefault()
      listen()
    }
  })
  useEffect(() => {
    const f = (e: KeyboardEvent) => keysRef.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [keysRef])

  const readyCount = l.done.filter(Boolean).length + (l.passed && !l.done[l.string] ? 1 : 0)
  const [big, small] = prompt(l, changes && input === 'listening', strings, onlyCheck)
  const cents = l.cents === null ? null : Math.round(l.cents)
  return (
    <div className="tuner">
      <Headstock ref={headstock} l={l} strings={strings} onString={pick} />
      {onLeave && <button className="round tuner-leave" onClick={onLeave} aria-label="Voltar"><Glyph name="back" /></button>}
      <div hidden={l.phase === 'ready'} className={`tuner-prompt ${l.passed || (l.inTune && l.sounding) ? 'right' : ''}`}>
        {/* Só a instrução é lida em voz alta: o número muda rápido demais. */}
        <strong aria-live="polite">{input === 'listening' ? big : input === 'error' ? 'Não estou ouvindo' : 'Abrindo a entrada'}</strong>
        <span>{input === 'listening' ? small : input === 'error' ? error : 'Se o navegador perguntar, libere o microfone.'}</span>
        <small><b>{readyCount} de 6 {l.phase === 'tune' ? 'afinadas' : 'conferidas'}</b> {tuningName(strings)}, A440</small>
        <span className="sr">{cents === null ? '' : `${noteName(strings[l.string])}, ${cents} centésimos`}</span>
      </div>
      <div className="tuner-bar">
        <div data-precisa="device"><InputButton listening={input === 'listening'} switchable /></div>
        <button className="pill" onClick={listen}><Glyph name="sound" size={20} /> Ouvir a nota</button>
        {l.phase !== 'ready' && <button className="pill" onClick={skip.act}>{skip.text}</button>}
        <span className="tuner-keys only-mouse">Setas trocam de corda, espaço toca a nota</span>
        <FullscreenButton />
      </div>
      {(input === 'error' || input === 'asleep') && (
        <div className="tuner-notice" role="alert">
          <h2>{input === 'error' ? 'Não estou ouvindo a guitarra' : 'Pronto para ouvir'}</h2>
          <p>{input === 'error' ? error : 'O navegador só libera o som depois de um clique.'}</p>
          <button className="btn btn-big" autoFocus onClick={() => (input === 'error' ? setTurn(attempt + 1) : void engine.start())}>{input === 'error' ? 'Tentar de novo' : 'Começar a afinar'}</button>
        </div>
      )}
      {l.phase === 'ready' && (
        <div className="tuner-notice ready" role="status">
          <h2>Guitarra afinada</h2>
          <div className="row">
            <button className="btn btn-big" autoFocus onClick={finish.act}>{finish.text}</button>
            <button className="btn btn-big btn-line" onClick={() => { tuner.restart(); setOnlyCheck(false); setL(tuner.state) }}>Afinar de novo</button>
          </div>
        </div>
      )}
    </div>
  )
}
