import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Afinador, type Leitura } from '../audio/afinador'
import { engine } from '../audio/engine'
import { nomeAfinacao, PADRAO, type Afinacao } from '../music/afinacao'
import { noteName, notaFalada, STRING_SPOKEN, stringNumber, TUNING } from '../music/theory'
import { log } from '../log/log'
import { tempoVisivel } from '../log/tempo'
import { anotaAfinada } from '../state/afinacao'
import { useStore } from '../state/store'
import { Cabeca, type CabecaHandle } from './afinador/Cabeca'
import { Glyph } from './Glyph'
import { useLatest, useWakeLock } from './hooks'
import { InputButton } from './InputPicker'
import { BotaoTelaCheia } from './telaCheia'
import { useEscuta } from './useEscuta'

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
  const [error, setError] = useState('')
  const [muda, setMuda] = useState(false)
  const [vez, setVez] = useState(0)
  const [acordada, setAcordada] = useState(true)
  const cabeca = useRef<CabecaHandle>(null)
  const cabo = useStore((s) => s.cabo)
  const aparelho = useStore((s) => s.entrada)

  useEffect(() => {
    const t0 = tempoVisivel()
    return () => log.ev({ tipo: 'ferramenta', nome: 'afinador', ms: tempoVisivel() - t0 })
  }, [])

  // Outra entrada, ou outra tentativa, começa a contar o silêncio do zero.
  const silencio = useRef({ som: 0, desde: 0 })
  useEffect(() => {
    silencio.current = { som: 0, desde: 0 }
    setError('')
    setMuda(false)
  }, [vez, aparelho])
  const aberta = useEscuta(true, (f) => {
    const s = silencio.current
    s.desde ||= f.at
    if (f.level > 0.0012) s.som = f.at
    setMuda(f.at - Math.max(s.som, s.desde) > 7)
    cabeca.current?.som(Math.min(1, Math.sqrt(f.level) * 3))
    const antes = afinador.estado
    const n = afinador.ouve(f)
    if (n.fase !== antes.fase || n.corda !== antes.corda || n.cents !== antes.cents || n.soando !== antes.soando || n.segura !== antes.segura || n.medidor !== antes.medidor || n.passou !== antes.passou || n.pronta !== antes.pronta) setL(n)
    // Pelo microfone o app ouviria o próprio sinal.
    if (cabo && n.passou && !antes.passou) engine.jingle('acerto')
    if (n.fase === 'pronta' && antes.fase !== 'pronta') {
      if (cabo) engine.jingle('acerto')
      anotaAfinada(cordas)
      onAllTuned?.()
    }
  }, setError, { entrada: aparelho, vez })
  // Aberta sem clique, a entrada fica muda até a pessoa tocar na tela.
  useLayoutEffect(() => {
    if (!aberta) return
    const ve = () => setAcordada(engine.ctx?.state === 'running')
    ve()
    engine.ctx?.addEventListener('statechange', ve)
    return () => engine.ctx?.removeEventListener('statechange', ve)
  }, [aberta])

  const entrada = error ? 'erro' : !aberta ? 'abrindo' : acordada ? 'ouvindo' : 'dormindo'
  useWakeLock(entrada === 'ouvindo')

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
