import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { engine } from '../../audio/engine'
import { log } from '../../log/log'
import { semitons, type Afinacao } from '../../music/afinacao'
import { faltam, seguinte, VEZES, type Feitos } from '../../music/aquecimento'
import { chordNotes, semCordas } from '../../music/chart'
import { fingerSteps, voicingFor } from '../../music/chords'
import { spokenChord } from '../../music/theory'
import { useStore } from '../../state/store'
import { FINGER_COLORS } from '../../three/fingers'
import { ChordDiagram } from '../../ui/ChordDiagram'
import { Glyph } from '../../ui/Glyph'
import { useWakeLock } from '../../ui/hooks'
import { OuveAcorde } from '../../ui/OuveAcorde'
import { useEspaco } from '../../ui/treino/rodada'
import { useOuvir } from '../../ui/useEscuta'

/** Tempo para ver que valeu antes de a carta virar. */
const VIRA = 900
/** Tempo para comemorar o último acorde antes de a música abrir sozinha: as mãos estão na guitarra, não no mouse. */
const ABRE = 1500

const Vezes = ({ n }: { n: number }) => <span className="vezes" aria-hidden>{Array.from({ length: VEZES }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span>

function Carta({ nome }: { nome: string }) {
  return <><strong>{nome}</strong><span className="carta-nome">{spokenChord(nome)}</span><ChordDiagram name={nome} width={190} /></>
}

type Props = {
  acordes: string[]
  feitos: Feitos
  onTocou: (acorde: string) => void
  onIr: () => void
  afinacao: Afinacao
  /** Casa do capotraste que a pessoa vai usar; 0 sem ele. */
  capo: number
  /** Versão e tom: quem achou um acorde difícil troca aqui, antes de tocar. */
  children?: ReactNode
}

/** Antes da música, uma carta por acorde. A música abre sozinha depois que cada um soou duas vezes. */
export function Aquecimento({ acordes, feitos, onTocou, onIr, afinacao, capo, children }: Props) {
  const [escolha, setEscolha] = useState<string | null>(null)
  const [antes, setAntes] = useState('')
  const [indo, setIndo] = useState(false)
  const pendentes = faltam(acordes, feitos)
  const atual = escolha && acordes.includes(escolha) ? escolha : (pendentes[0] ?? acordes[0])
  const pronto = !pendentes.length
  const notas = useMemo(() => semCordas(chordNotes(atual), afinacao), [atual, afinacao])
  const passos = useMemo(() => fingerSteps(voicingFor(atual)!), [atual])
  const soa = semitons(afinacao) + capo
  const [ouvir] = useOuvir()
  const cabo = useStore((s) => s.cabo)
  const sabe = useStore((s) => !!s.chords[atual])
  const practiced = useStore((s) => s.practiced)
  /** Pelo microfone, o exemplo do app soaria como a pessoa tocando. */
  const calado = useRef(0)
  const vira = useRef(0)
  const ultima = useRef(-Infinity)
  const ir = useRef<HTMLButtonElement>(null)
  useWakeLock(!pronto)
  // Trocar de versão ou de tom no meio da espera pode trazer acorde novo.
  useEffect(() => () => {
    clearTimeout(vira.current)
    setIndo(false)
  }, [acordes])
  useEffect(() => {
    if (pronto) ir.current?.focus()
  }, [pronto])

  const mostra = (c: string) => {
    // Quem escolhe um acorde quer tocar mais um pouco: a música espera pelo botão.
    clearTimeout(vira.current)
    setIndo(false)
    setAntes('')
    setEscolha(c)
  }
  const tocou = () => {
    const n = (feitos[atual] ?? 0) + 1
    // Sem prender a escolha, a carta trocaria na mesma hora em que o acorde fica pronto.
    setEscolha(atual)
    onTocou(atual)
    if (n !== VEZES) return
    practiced(atual, true)
    const proximo = seguinte(acordes, { ...feitos, [atual]: n }, atual)
    if (!proximo) {
      if (cabo || !ouvir) engine.jingle('vitoria')
      clearTimeout(vira.current)
      setIndo(true)
      vira.current = window.setTimeout(onIr, ABRE)
      return
    }
    clearTimeout(vira.current)
    vira.current = window.setTimeout(() => {
      setAntes(atual)
      setEscolha(proximo)
    }, VIRA)
  }
  const marca = () => {
    // Toque duplo no botão não vale por duas batidas, nem depois de a carta já estar pronta para virar.
    const agora = performance.now()
    if (agora - ultima.current < 400 || (feitos[atual] ?? 0) >= VEZES) return
    ultima.current = agora
    log.ev({ tipo: 'acorde', acorde: atual, como: 'autoavaliado', ok: true, ms: 0 })
    tocou()
  }
  useEspaco(!ouvir && !pronto, marca)
  const exemplo = () => {
    engine.start()
    engine.strum(notas.map((n) => ({ ...n, fret: n.fret + soa })), { stroke: 'd', dur: 2, tone: 'limpo' })
    if (!cabo) calado.current = engine.now + 3
  }
  const n = Math.min(VEZES, feitos[atual] ?? 0)

  return (
    <section className="aquece">
      <header>
        <h2>{pronto ? 'Acordes na mão' : 'Primeiro, os acordes'}</h2>
        <p>{indo ? 'Todos soaram. A música já vai abrir.' : pronto ? 'Todos soaram. Pode ir, ou toque mais algum na lista.' : `Toque cada acorde ${VEZES} vezes para abrir a música.`}</p>
      </header>
      <div className="aquece-lista" role="group" aria-label="Acordes da música">
        {acordes.map((c) => {
          const v = Math.min(VEZES, feitos[c] ?? 0)
          return <button key={c} className={v >= VEZES ? 'feito-ja' : ''} aria-current={c === atual || undefined} aria-label={`${spokenChord(c)}, ${v} de ${VEZES}`} onClick={() => mostra(c)}><strong>{c}</strong><Vezes n={v} /></button>
        })}
      </div>
      <div className="aquece-meio">
        <div className="mesa">
          {pendentes.length > 1 && <div className="carta carta-atras" aria-hidden />}
          <div key={atual} className="carta"><Carta nome={atual} />{n >= VEZES && <span className="carimbo"><Glyph name="certo" size={64} /></span>}</div>
          {antes && antes !== atual && <div key={`f${antes}`} className="carta carta-foi" aria-hidden><Carta nome={antes} /><span className="carimbo"><Glyph name="certo" size={64} /></span></div>}
        </div>
        <div className="aquece-lado">
          <p className="aquece-conta" aria-live="polite"><Vezes n={n} /> <strong>{n} de {VEZES}</strong> <span className="muted">{sabe ? 'Você já sabe este' : 'Acorde novo'}</span></p>
          {!ouvir && <button className="tap-pad" disabled={n >= VEZES} onClick={marca}>Toquei {atual}<span className="only-mouse">, ou barra de espaço</span></button>}
          <OuveAcorde nome={atual} notas={notas} calado={calado} semitons={soa} onSoou={(_, valeu) => { if (valeu) tocou() }} />
          <ul className="fingers static">
            {passos.map((p) => <li key={p.finger} className="on"><span><i style={{ background: FINGER_COLORS[p.finger] }}>{p.finger}</i>{p.text}</span></li>)}
          </ul>
          <div className="row">
            <button className="btn btn-line" onClick={exemplo}><Glyph name="som" /> Ouvir o {atual}</button>
            <button ref={ir} className="btn btn-big" disabled={!pronto} onClick={onIr}><Glyph name="tocar" /> Ir para a música</button>
          </div>
          {!pronto && <p className="muted">{pendentes.length === 1 ? 'Falta 1 acorde.' : `Faltam ${pendentes.length} acordes.`}{ouvir && ' Se o app não reconhecer um acorde que está certo, pare de ouvir e marque você.'}</p>}
        </div>
      </div>
      {children && <details className="aquece-versao"><summary>Algum está difícil? Troque a versão ou o tom</summary>{children}</details>}
    </section>
  )
}
