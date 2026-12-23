import { useEffect, useRef, useState } from 'react'
import { Afinador, type Leitura } from '../audio/afinador'
import { engine } from '../audio/engine'
import { mic, micError } from '../audio/mic'
import { nomeAfinacao, PADRAO, type Afinacao } from '../music/afinacao'
import { noteName, notaFalada, STRING_SPOKEN, stringNumber, TUNING } from '../music/theory'
import { log } from '../log/log'
import { tempoVisivel } from '../log/tempo'
import { anotaAfinada } from '../state/afinacao'
import { useStore } from '../state/store'
import { Cabeca, type CabecaHandle } from './afinador/Cabeca'
import { Glyph } from './Glyph'
import { touchActivity, useLatest, useWakeLock } from './hooks'
import { InputButton } from './InputPicker'
import { BotaoTelaCheia } from './telaCheia'

type Acao = { texto: string; faz: () => void }
type Props = {
  onAllTuned?: () => void
  onSair?: () => void
  pular: Acao
  fim: Acao
  cordas?: Afinacao
  /** Só conferir as seis cordas, afinando a que estiver fora. */
  confere?: boolean
}
type Entrada = 'abrindo' | 'ouvindo' | 'dormindo' | 'erro'

/** "Mi grave" só existe na afinação padrão; fora dela vale o nome da nota. */
const nomeDaCorda = (cordas: Afinacao, i: number) => (cordas[i] === TUNING[i] ? STRING_SPOKEN[i] : notaFalada(cordas[i]))

/** O que fazer agora, em uma linha grande e uma pequena. */
function fala(l: Leitura, muda: boolean, cordas: Afinacao, confere: boolean): [string, string] {
  const nota = nomeDaCorda(cordas, l.corda)
  const nome = `${stringNumber(l.corda)}ª corda`
  if (l.fase === 'pronta') return ['Guitarra afinada', 'As seis cordas estão no lugar.']
  if (muda) return ['Não chega som', 'Confira o volume da guitarra, o cabo e a entrada escolhida.']
  if (l.passou) return ['Afinada', `${nome} pronta. A próxima já vem.`]
  if (l.pronta !== null) return [`A ${stringNumber(l.pronta)}ª já está pronta`, `Agora toque a ${nome}, ${nota}.`]
  if (l.cents === null) {
    if (l.fase === 'conferir') return [l.medidor ? `Acerte a ${nome}` : confere ? `Toque a ${nome}` : `Confira: toque a ${nome}`, l.medidor ? (confere ? 'Ela está fora do lugar.' : 'Ela saiu do lugar enquanto você afinava as outras.') : confere ? 'Solta, uma corda por vez. Se alguma estiver fora, o medidor aparece.' : 'Afinar uma corda mexe nas outras. Toque as que faltam, uma por vez.']
    return [`Toque a ${nome}`, `${nota}, solta`]
  }
  if (Math.abs(l.cents) > 250) return [`Esta é a ${nome}?`, l.cents < 0 ? 'O som está muito grave. Se for ela, aperte bastante.' : 'O som está muito agudo. Se for ela, solte bastante.']
  if (l.afinada || !l.medidor) return ['Segure', `${nome}, ${nota}`]
  return l.cents < 0 ? ['Aperte a tarraxa', 'A corda está baixa.'] : ['Solte a tarraxa', 'A corda está alta.']
}

/**
 * Afinador guiado, no jeito do Rocksmith: começa a ouvir sozinho, prende numa corda por vez, passa quando a nota
 * firma e no fim confere as seis.
 */
export function Tuner({ onAllTuned, onSair, pular, fim, cordas = PADRAO, confere = false }: Props) {
  const [afinador] = useState(() => new Afinador(cordas, confere))
  /** "Afinar de novo" deixa de ser só uma conferência. */
  const [soConfere, setSoConfere] = useState(confere)
  const [l, setL] = useState<Leitura>(() => afinador.estado)
  const [entrada, setEntrada] = useState<Entrada>('abrindo')
  const [error, setError] = useState('')
  const [muda, setMuda] = useState(false)
  const [vez, setVez] = useState(0)
  const cabeca = useRef<CabecaHandle>(null)
  const cabo = useStore((s) => s.cabo)
  const aparelho = useStore((s) => s.entrada)
  const agora = useLatest({ onAllTuned, cabo, cordas })
  useWakeLock(entrada === 'ouvindo')

  useEffect(() => {
    const t0 = tempoVisivel()
    return () => log.ev({ tipo: 'ferramenta', nome: 'afinador', ms: tempoVisivel() - t0 })
  }, [])

  useEffect(() => {
    let stop: (() => void) | null = null
    let gone = false
    let som = 0
    let desde = 0
    setError('')
    setMuda(false)
    setEntrada('abrindo')
    const acorda = () => !gone && setEntrada(engine.ctx?.state === 'running' ? 'ouvindo' : 'dormindo')
    mic.listen((f) => {
      desde ||= f.at
      if (f.level > 0.0012) som = f.at
      if (f.onset) touchActivity()
      setMuda(f.at - Math.max(som, desde) > 7)
      cabeca.current?.som(Math.min(1, Math.sqrt(f.level) * 3))
      const antes = afinador.estado
      const n = afinador.ouve(f)
      if (n.fase !== antes.fase || n.corda !== antes.corda || n.cents !== antes.cents || n.soando !== antes.soando || n.segura !== antes.segura || n.medidor !== antes.medidor || n.passou !== antes.passou || n.pronta !== antes.pronta) setL(n)
      // Pelo microfone o app ouviria o próprio sinal.
      if (agora.current.cabo && n.passou && !antes.passou) engine.jingle('acerto')
      if (n.fase === 'pronta' && antes.fase !== 'pronta') {
        if (agora.current.cabo) engine.jingle('acerto')
        anotaAfinada(agora.current.cordas)
        agora.current.onAllTuned?.()
      }
    }).then((s) => {
      if (gone) return s()
      stop = s
      mic.onLost = () => {
        setEntrada('erro')
        setError('A entrada de áudio foi desconectada. Ligue o cabo e tente de novo.')
      }
      engine.ctx?.addEventListener('statechange', acorda)
      acorda()
    }, (e) => {
      if (gone) return
      setError(micError(e))
      setEntrada('erro')
    })
    return () => {
      gone = true
      stop?.()
      mic.onLost = () => {}
      engine.ctx?.removeEventListener('statechange', acorda)
    }
  }, [vez, aparelho, afinador, agora])

  const ir = (corda: number) => {
    afinador.ir((corda + 6) % 6)
    setSoConfere(false)
    setL(afinador.estado)
  }
  const ouvir = () => {
    if (!cabo) afinador.ignora(engine.start().currentTime + 2.6)
    engine.pluck(l.corda, cordas[l.corda] - TUNING[l.corda], { tone: 'limpo', vel: 0.8, dur: 2 })
    setL(afinador.estado)
  }
  const teclas = useLatest((e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, select, textarea, dialog')) return
    if (e.key === 'ArrowRight') ir(l.corda + 1)
    else if (e.key === 'ArrowLeft') ir(l.corda - 1)
    else if (e.key === 'Escape') onSair?.()
    else if (e.code === 'Space' && !(e.target as HTMLElement).closest('button, a')) {
      e.preventDefault()
      ouvir()
    }
  })
  useEffect(() => {
    const f = (e: KeyboardEvent) => teclas.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [teclas])

  const prontas = l.feitas.filter(Boolean).length + (l.passou && !l.feitas[l.corda] ? 1 : 0)
  const [grande, pequena] = fala(l, muda && entrada === 'ouvindo', cordas, soConfere)
  const cents = l.cents === null ? null : Math.round(l.cents)
  return (
    <div className="afinador">
      <Cabeca ref={cabeca} l={l} cordas={cordas} onCorda={ir} />
      {onSair && <button className="round afinador-sair" onClick={onSair} aria-label="Voltar"><Glyph name="voltar" /></button>}
      <div hidden={l.fase === 'pronta'} className={`afinador-fala ${l.passou || (l.afinada && l.soando) ? 'certa' : ''}`}>
        {/* Só a instrução é lida em voz alta: o número muda rápido demais. */}
        <strong aria-live="polite">{entrada === 'ouvindo' ? grande : entrada === 'erro' ? 'Não estou ouvindo' : 'Abrindo a entrada'}</strong>
        <span>{entrada === 'ouvindo' ? pequena : entrada === 'erro' ? error : 'Se o navegador perguntar, libere o microfone.'}</span>
        <small><b>{prontas} de 6 {l.fase === 'afinar' ? 'afinadas' : 'conferidas'}</b> {nomeAfinacao(cordas)}, A440</small>
        <span className="sr">{cents === null ? '' : `${noteName(cordas[l.corda])}, ${cents} centésimos`}</span>
      </div>
      <div className="afinador-barra">
        <div data-precisa="aparelho"><InputButton listening={entrada === 'ouvindo'} trocavel /></div>
        <button className="pill" onClick={ouvir}><Glyph name="som" size={20} /> Ouvir a nota</button>
        {l.fase !== 'pronta' && <button className="pill" onClick={pular.faz}>{pular.texto}</button>}
        <span className="afinador-teclas only-mouse">Setas trocam de corda, espaço toca a nota</span>
        <BotaoTelaCheia />
      </div>
      {(entrada === 'erro' || entrada === 'dormindo') && (
        <div className="afinador-aviso" role="alert">
          <h2>{entrada === 'erro' ? 'Não estou ouvindo a guitarra' : 'Pronto para ouvir'}</h2>
          <p>{entrada === 'erro' ? error : 'O navegador só libera o som depois de um clique.'}</p>
          <button className="btn btn-big" autoFocus onClick={() => (entrada === 'erro' ? setVez(vez + 1) : void engine.start())}>{entrada === 'erro' ? 'Tentar de novo' : 'Começar a afinar'}</button>
        </div>
      )}
      {l.fase === 'pronta' && (
        <div className="afinador-aviso pronta" role="status">
          <h2>Guitarra afinada</h2>
          <div className="row">
            <button className="btn btn-big" autoFocus onClick={fim.faz}>{fim.texto}</button>
            <button className="btn btn-big btn-line" onClick={() => { afinador.recomeca(); setSoConfere(false); setL(afinador.estado) }}>Afinar de novo</button>
          </div>
        </div>
      )}
    </div>
  )
}
