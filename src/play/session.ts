import { EMPTY_TALLY, Judge, ONSET_BACK, worstSpot, type Outcome, type Spot, type Tally, type Verdict } from '../audio/judge'
import { micError, type MicFrame } from '../audio/mic'
import { Transport, type RecordingTrack, type Engine } from '../audio/transport'
import type { LogEvent } from '../log/events'
import { likelyPosition } from '../music/fretboard'
import { earFor, type Chart, type ChartEvent } from '../music/chart'
import { NOTES } from '../music/theory'
import type { Mode } from '../types/mode'
import { Signal } from './signal'

const MOOD: Record<Verdict, number> = { perfect: 0.05, good: 0.02, miss: -0.08 }
const BAND = 0.75
/** Pelo microfone a banda baixa, para o app não avaliar a si mesmo. */
const BAND_LOW = 0.4

export type PlaySettings = { mode: Mode; cable: boolean; speed: number; loop: boolean; guide: boolean; drums: boolean; click: boolean }
/** Tudo que a sessão usa do mundo. No app são o motor de som, o microfone e o registro; no teste, peças de mentira. */
export type World = {
  /** Também é o relógio: `som.now` diz em que ponto da música estamos. */
  engine: Engine & { readonly latency: number; setDrumVolume: (v: number) => void }
  input: { listen: (onFrame: (f: MicFrame) => void, onLost: () => void) => Promise<() => void> }
  log: { add: (e: LogEvent) => void; newAttempt: () => string }
  /** Hora do computador, em ms, só para dizer no registro quanto a tentativa durou. */
  now: () => number
  /** Perguntado na hora de registrar: o nome só aparece depois que a entrada abre. */
  inputName: () => string
  notices: {
    /** A música vai começar agora, com a entrada já aberta. */
    started: () => void
    /** A pessoa está treinando, mesmo sem tocar na tela. */
    activity: () => void
    /** A entrada não abriu e a sessão seguiu sem avaliar. */
    mode: (m: Mode) => void
    event: (i: number) => void
    play: (notes: ChartEvent['notes']) => void
    markMiss: (string: number, fret: number | null) => void
  }
}
/** A gravação da música. Cada velocidade precisa ser preparada antes de tocar. */
export type PlayableRecording = RecordingTrack & {
  /** Devolve falso se outra velocidade foi pedida no caminho. */
  prepare: (speed: number) => Promise<boolean>
  /** No microfone aberto ela baixa junto com a banda. */
  muted: (yes: boolean) => void
}
export type Result = { score: number | null; spot: Spot | null; silent?: boolean; skipped?: number }
/** O que a tela mostra. Troca de objeto a cada mudança, e só quando algo mudou. */
export type Board = {
  playing: boolean
  /** A gravação está chegando ou sendo esticada para a velocidade pedida. */
  preparing: boolean
  /** Contagem de entrada; 0 quando a música já entrou. */
  countIn: number
  /** Último evento que passou; -1 antes do primeiro. */
  index: number
  tally: Tally
  /** Resposta de cada nota até aqui. */
  answers: (Outcome | undefined)[]
  /** Ânimo do público, de 0 a 1. */
  crowd: number
  result: Result | null
  error: string
  /** Última tentativa, para ligar a autoavaliação a ela no registro. */
  attempt: string
}
const CLEARED = { tally: EMPTY_TALLY, answers: [], crowd: 0.5, result: null }

/** Primeiro evento a partir de um tempo. Sem nenhum, devolve o total de eventos. */
const first = (chart: Chart, beat: number) => {
  const i = chart.events.findIndex((e) => e.beat >= beat - 1e-6)
  return i < 0 ? chart.events.length : i
}
/** O mesmo, para mostrar na tela: depois do último, fica nele. */
const shownIndex = (chart: Chart, beat: number) => Math.min(chart.events.length - 1, first(chart, beat))

/** Tocar um chart, do começar ao resultado: abre a entrada, liga a banda, avalia e registra. Não conhece a tela. */
export class Session {
  /** Posição em tempos e, na contagem de entrada, o ponto de onde a música vai largar. */
  readonly position = new Signal<[number, number]>()
  /** Resposta de uma nota. `(-1, null)` manda limpar as que estão na pista. */
  readonly answer = new Signal<[number, Outcome | null]>()
  private board: Board = { ...CLEARED, playing: false, preparing: false, countIn: 0, index: -1, error: '', attempt: '' }
  private subscribers = new Set<() => void>()
  private settings: PlaySettings | null = null
  private band: Transport | null = null
  private recording: PlayableRecording | undefined
  private judge: Judge | null = null
  private closeInput: (() => void) | null = null
  private isOpen: { tid: string; t0: number } | null = null
  /** Muda a cada começo e a cada parada: quem esperou a entrada abrir confere se ainda é a sua vez. */
  private turn = 0
  /** Atraso do aparelho já aprendido: vale para a próxima volta no mesmo modo. */
  private delay: { mode: Mode; s: number } | null = null
  /** De onde a música larga, em tempos. */
  private start = 0
  /** Largada ou evento e volta do quadro anterior. */
  private seenAt: { at: number; lap: number } | null = null

  constructor(private world: World, private chart: Chart) {}

  subscribe = (f: () => void) => {
    this.subscribers.add(f)
    return () => void this.subscribers.delete(f)
  }
  read = () => this.board
  private changes(p: Partial<Board>) {
    if ((Object.keys(p) as (keyof Board)[]).every((k) => Object.is(p[k], this.board[k]))) return
    this.board = { ...this.board, ...p }
    this.subscribers.forEach((f) => f())
  }

  /** Outra música, ou outra versão dela: recomeça do zero. Com `gravacao`, o chart traz as `marcas` dela. */
  change(chart: Chart, recording?: PlayableRecording) {
    // Para a que estava tocando antes de esquecer dela.
    this.interrupt()
    this.chart = chart
    this.recording = recording
    this.start = 0
    this.rewind()
    this.clear()
  }
  /** Os interruptores valem na hora, com a música tocando. */
  adjust(a: PlaySettings) {
    this.settings = a
    if (this.band) Object.assign(this.band.o, { guide: a.guide && (a.mode !== 'mic' || a.cable), drums: a.drums, click: a.click })
  }
  changeSpeed(speed: number) {
    const { band, recording, chart, turn } = this
    if (!recording || !band?.playing) return band?.setSpeed(speed)
    // A velocidade antiga segue até a nova ficar pronta, e a nova entra no começo do compasso.
    this.changes({ preparing: true })
    void recording.prepare(speed).catch(() => false).then((applied) => {
      if (!applied || turn !== this.turn) return
      this.changes({ preparing: false })
      const bar = Math.floor(Math.max(band.from, band.beat) / chart.meter) * chart.meter
      band.setSpeed(speed)
      this.seek(bar % chart.beats)
    })
  }

  /** `trecho` são os compassos [de, até) da música, quando o chart é só um pedaço. */
  async begin(a: PlaySettings, section?: [number, number]) {
    // Nunca duas bandas ao mesmo tempo: o que estiver tocando ou abrindo para aqui.
    this.interrupt()
    const turn = ++this.turn
    const { chart } = this
    const { engine, input, log, notices } = this.world
    this.settings = a
    this.changes({ error: '' })
    this.clear()
    engine.start()
    let { mode } = a
    let onFrame: ((f: MicFrame) => void) | null = null
    if (mode === 'mic') {
      try {
        const close = await input.listen((f) => {
          if (f.onset) notices.activity()
          onFrame?.(f)
        }, () => {
          if (turn !== this.turn) return
          this.rewind()
          this.changes({ error: 'A entrada de áudio foi desconectada. Ligue o cabo e toque de novo.' })
        })
        // A pessoa pode ter saído da tela enquanto o navegador pedia permissão.
        if (turn !== this.turn) return close()
        this.closeInput = close
      } catch (e) {
        if (turn !== this.turn) return
        this.changes({ error: micError(e) })
        // A guitarra no cabo é a escolha da pessoa: um cabo solto não pode desligar a avaliação para sempre.
        if (a.cable) return
        mode = 'free'
        this.settings = { ...this.settings, mode }
        notices.mode(mode)
      }
    }
    let { speed } = a
    const { recording } = this
    if (recording) {
      this.changes({ preparing: true })
      try {
        // A pessoa pode mudar a velocidade enquanto espera.
        do {
          speed = this.settings.speed
          await recording.prepare(speed)
          if (turn !== this.turn) return
        } while (speed !== this.settings.speed)
      } catch {
        if (turn !== this.turn) return
        this.interrupt()
        this.changes({ error: 'Não consegui abrir a gravação. Desligue o botão Gravação para tocar com a banda do app.' })
        return
      }
      this.changes({ preparing: false })
    }
    // Só agora: o pedido de permissão do microfone derrubaria a tela cheia.
    notices.started()
    // No microfone, a guia fica muda e a banda baixa. No cabo não precisa.
    const isOpen = mode === 'mic' && !a.cable
    engine.setDrumVolume(isOpen ? BAND_LOW : BAND)
    recording?.muted(isOpen)
    const judges = mode !== 'free'
    const band = (this.band = new Transport({
      chart, recording, speed: speed, loop: a.loop && !judges, guide: a.guide && !isOpen, drums: a.drums, click: a.click,
      onEnd: () => this.finished(mode),
    }, engine))
    const tid = log.newAttempt()
    this.changes({ attempt: tid })
    const ear = earFor(chart)
    this.judge = judges
      ? new Judge(ear.events, (i) => band.timeOf(chart.events[i].beat), (i, o) => this.answered(i, o, { tid, mode, bar: section?.[0] ?? 0 }),
        this.delay?.mode === mode ? this.delay.s : engine.latency)
      : null
    if (mode === 'mic') {
      onFrame = (f) => {
        if (!this.judge || !band.playing || band.beat < band.from - 0.5) return
        if (f.onset) this.judge.onset(f.at - ONSET_BACK)
        this.judge.hear(f.samples, f.rate * ear.rate, f.at)
        this.judge.expire(f.at, 0.42)
      }
    }
    this.isOpen = { tid, t0: this.world.now() }
    log.add({
      type: 'attempt', tid, style: chart.kind, mode, bpm: chart.bpm, speed, bars: chart.beats / chart.meter, events: chart.events.length,
      ...(section ? { section } : {}), loop: band.o.loop, guide: band.o.guide, drums: a.drums, click: a.click,
      // O nome de um fone pode trazer o nome da pessoa; o da pedaleira ou placa interessa.
      input: a.cable ? this.world.inputName() : '', cable: a.cable, latency: engine.latency,
    })
    if (this.start) this.judge?.seek(first(chart, this.start))
    this.seenAt = null
    band.play(this.start)
    // O que a pessoa mexeu enquanto a entrada abria.
    this.adjust(this.settings)
    this.changes({ playing: true })
  }

  /** Para e volta para onde largou. */
  rewind() {
    this.interrupt()
    this.changes({ index: this.start ? shownIndex(this.chart, this.start) : -1 })
    // As cores da volta que passou não podem ficar na pista parada.
    this.answer.emit(-1, null)
    this.position.emit(this.start, 0)
  }
  /** A pessoa diz que terminou: volta ao começo e pede a opinião dela. */
  finish() {
    this.start = 0
    this.rewind()
    this.changes({ result: { score: null, spot: null } })
  }
  /** Para onde estiver, sem arrumar a tela. Serve para sair dela. */
  interrupt() {
    this.closeAttempt(false)
    this.turn++
    this.band?.stop()
    this.closeInput?.()
    this.closeInput = null
    this.world.engine.setDrumVolume(BAND)
    this.changes({ playing: false, preparing: false, countIn: 0 })
  }

  /** Leva a música para um tempo. Tocando, larga dali com contagem; parada, é dali que ela começa. */
  seek(beat: number) {
    const { chart, band, judge } = this
    const target = Math.min(Math.max(0, beat), Math.max(0, chart.beats - 1))
    this.start = target
    if (band?.playing) {
      band.stop()
      if (judge) {
        judge.seek(first(chart, target))
        this.changes({ tally: judge.tally, answers: [...judge.outcomes] })
      }
      this.answer.emit(-1, null)
      band.play(target)
    } else {
      this.changes({ index: target ? shownIndex(chart, target) : -1 })
      this.position.emit(target, 0)
    }
    if (chart.events.length) this.world.notices.event(shownIndex(chart, target))
  }

  /** Uma batida no ritmo, na tela ou no teclado. */
  hits() {
    if (this.band?.playing) this.judge?.tap(this.world.engine.now)
  }

  /** A tela chama a cada quadro enquanto toca. Só lê o relógio: a avaliação não depende de quantos quadros saem. */
  frame() {
    const { chart, band } = this
    const { notices, engine } = this.world
    if (!band?.playing) return
    notices.activity()
    const beat = band.beat
    const input = beat < band.from
    const lap = Math.max(0, Math.floor(beat / chart.beats))
    const local = beat < 0 ? beat : beat - lap * chart.beats
    this.position.emit(beat >= chart.beats && !band.o.loop ? chart.beats : local, input ? band.from : 0)
    this.changes({ countIn: input ? Math.min(chart.meter, chart.meter + Math.floor(beat - band.from) + 1) : 0 })
    if (this.settings?.mode === 'tap') this.judge?.expire(engine.now)
    let i = -1
    if (!input) for (let k = 0; k < chart.events.length && chart.events[k].beat <= local + 0.02; k++) i = k
    // Na contagem, cada largada tem o seu número: voltar duas vezes seguidas também atualiza a tela.
    const at = input ? -1 - band.from : i
    if (this.seenAt?.at === at && this.seenAt.lap === lap) return
    this.seenAt = { at, lap }
    this.changes({ index: input && band.from ? shownIndex(chart, band.from) : i })
    if (i < 0) return
    notices.play(chart.events[i].notes)
    notices.event(i)
  }

  private clear() {
    this.changes(CLEARED)
    this.answer.emit(-1, null)
  }

  private answered(i: number, o: Outcome, { tid, mode, bar }: { tid: string; mode: Mode; bar: number }) {
    const { chart, judge, band } = this
    const { log, notices } = this.world
    this.answer.emit(i, o)
    const e = chart.events[i]
    // Vermelho na guitarra: a corda que falhou no acorde, ou onde a nota trocada fica.
    if (o.slip) notices.markMiss(6 - o.slip.string, null)
    else if (o.reason === 'note' && o.heardAs && e.notes.length === 1) {
      const where = likelyPosition(NOTES.indexOf(o.heardAs), e.notes[0])
      if (where) notices.markMiss(where.string, where.fret)
    }
    log.add({
      type: 'note', tid, i, beat: e.beat, bar: Math.floor(e.beat / chart.meter) + bar, v: o.v, reason: o.reason, heard: o.heardAs, offset: o.ms, slip: o.slip,
      target: { chord: e.chord, notes: e.notes.map((n) => ({ string: n.string, fret: n.fret, finger: n.finger })), technique: e.tech, stroke: e.stroke },
      previous: chart.events[i - 1]?.chord, bpm: Math.round(chart.bpm * band!.o.speed), mode, listening: judge!.awake,
    })
    this.changes({ tally: judge!.tally, answers: [...judge!.outcomes], crowd: Math.min(1, Math.max(0, this.board.crowd + MOOD[o.v])) })
  }

  private finished(mode: Mode) {
    const { chart, judge } = this
    judge?.expire(Infinity)
    const silent = !!judge && !judge.awake
    if (judge && !silent) this.delay = { mode, s: judge.delay }
    const result: Result = {
      score: judge ? judge.score : null,
      spot: judge ? worstSpot(chart.events, judge.outcomes, chart.meter, chart.beats / chart.meter) : null,
      silent, skipped: judge?.skipped ?? 0,
    }
    this.closeAttempt(true)
    this.start = 0
    this.rewind()
    this.changes({ result })
  }

  /** Fecha a tentativa no registro. Parar no meio também conta: desistir é informação. */
  private closeAttempt(complete: boolean) {
    const a = this.isOpen
    if (!a) return
    this.isOpen = null
    const j = this.judge
    const { perfect, good, miss: error, best } = j?.tally ?? EMPTY_TALLY
    this.world.log.add({ type: 'end', tid: a.tid, complete, score: j?.awake ? j.score : null, perfect, good, miss: error, streak: best, ms: this.world.now() - a.t0 })
  }
}
