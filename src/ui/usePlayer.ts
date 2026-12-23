import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { engine } from '../audio/engine'
import { mic } from '../audio/mic'
import { retorno } from '../audio/retorno'
import { log } from '../log/log'
import type { Chart } from '../music/chart'
import { useStore } from '../state/store'
import { Sessao, type Ajustes, type Gravada } from '../tocar/sessao'
import type { GuitarHandle } from './Guitar3D'
import { touchActivity, useLatest, useWakeLock } from './hooks'
import type { HudState } from './hud/types'
import { entraTelaCheia } from './telaCheia'
import { useAvaliar } from './useAvaliar'
import { useTeclaTocar } from './useTeclaTocar'
import { useVista } from './useVista'

const SPEEDS = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25]

type Opcoes = {
  onEvent?: (index: number) => void
  /** Compassos [de, até) da música, quando o chart é só um pedaço. */
  trecho?: [number, number]
  /** Troca o que a barra de espaço faz com a música parada, para quem controla as voltas por conta própria. */
  onPlay?: () => void
  /** Toca junto com ela. O chart precisa trazer as `marcas` da mesma gravação. */
  gravacao?: Gravada
  /** É um exercício, com a escolha de quem avalia separada da das músicas. */
  treino?: boolean
}

/** Liga uma Sessao à tela: guarda os ajustes, conta os quadros e repassa os avisos. O que acontece ao tocar está nela. */
export function usePlayer(chart: Chart, { onEvent, trecho, onPlay, gravacao, treino }: Opcoes = {}) {
  const [speed, setSpeed] = useState(0.8)
  const [loop, setLoop] = useState(false)
  const [guide, setGuide] = useState(true)
  const [drums, setDrums] = useState(true)
  const [click, setClick] = useState(chart.drums === 'nenhuma')
  const [mode, setMode] = useAvaliar(treino ? 'treino' : 'musica')
  const cable = useStore((x) => x.cabo)
  const guitar = useRef<GuitarHandle>(null)
  const evento = useLatest(onEvent)
  const [sessao] = useState(() => new Sessao({
    som: engine, entrada: mic, registro: log, agora: Date.now,
    nomeDaEntrada: () => useStore.getState().entrada.nome,
    avisos: {
      comecou: entraTelaCheia, atividade: touchActivity,
      evento: (i) => evento.current?.(i),
      toca: (notas) => guitar.current?.strum(notas),
      erra: (corda, casa) => guitar.current?.erra(corda, casa),
    },
  }, chart))
  const painel = useSyncExternalStore(sessao.assina, sessao.le)
  const playing = painel.tocando

  useEffect(() => () => sessao.interrompe(), [sessao])
  // A guitarra no fone já fica com o som da música assim que ela abre.
  useEffect(() => retorno.tocar(chart.tone), [chart.tone])
  useEffect(() => sessao.troca(chart, gravacao), [sessao, chart, gravacao])
  // Com a banda de verdade tocando, a do app só atrapalha, e o natural é a velocidade da música.
  const comGravacao = !!gravacao
  const antes = useRef(false)
  useEffect(() => {
    if (antes.current === comGravacao) return
    antes.current = comGravacao
    setSpeed(comGravacao ? 1 : 0.8)
    setDrums(!comGravacao)
    setGuide(!comGravacao)
  }, [comGravacao])
  // Em segundo plano o navegador segura os relógios e a banda atravessa: melhor parar.
  useEffect(() => {
    const hide = () => document.hidden && sessao.le().tocando && sessao.rebobina()
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [sessao])
  const volumes = useStore((x) => x.volumes)
  useEffect(() => engine.mistura(playing ? volumes : undefined), [playing, volumes])
  useEffect(() => () => engine.mistura(), [])
  useWakeLock(playing)
  const ajustes: Ajustes = { modo: mode, cabo: cable, velocidade: speed, repetir: loop, guia: guide, bateria: drums, clique: click }
  useEffect(() => sessao.ajusta(ajustes), [sessao, mode, cable, speed, loop, guide, drums, click]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!playing) return
    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      sessao.quadro()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, sessao])

  // Com os ajustes desta tela, e não os que o efeito já entregou: quem muda a velocidade e larga em seguida espera a nova.
  const start = (modo = mode) => sessao.comeca({ ...ajustes, modo }, trecho)
  const tap = useCallback(() => sessao.bate(), [sessao])
  const vai = useCallback((tempo: number) => sessao.vai(tempo), [sessao])
  const toggle = () => (playing ? sessao.rebobina() : void start())
  const at = SPEEDS.indexOf(speed)
  const step = (d: number) => {
    const s = SPEEDS[Math.min(SPEEDS.length - 1, Math.max(0, at + d))]
    setSpeed(s)
    sessao.acelera(s)
  }
  useTeclaTocar({ batendo: playing && mode === 'toque', bate: tap, alterna: playing ? toggle : (onPlay ?? toggle) })

  const { marks, frets } = useVista(chart, painel.indice)
  const hud: HudState = {
    chart, playing, preparando: painel.preparando, count: painel.contagem, tally: painel.placar, crowd: painel.publico, marks, frets, guitar, frame: sessao.posicao, outcome: sessao.resposta, respostas: painel.respostas, vai,
    c: { toggle, speed, step, slowest: at === 0, fastest: at === SPEEDS.length - 1, mode, loop, setLoop, guide, setGuide, drums, setDrums, click, setClick },
  }
  return { hud, last: painel.tentativa, result: painel.resultado, error: painel.erro, falta: painel.falta, tap, start, setMode, setSpeed: (x: number) => setSpeed(x), stop: () => sessao.termina() }
}
