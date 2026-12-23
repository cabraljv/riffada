import { EMPTY_TALLY, Judge, ONSET_BACK, worstSpot, type Outcome, type Spot, type Tally, type Verdict } from '../audio/judge'
import { micError, type MicFrame } from '../audio/mic'
import { Transport, type Faixa, type Som } from '../audio/transport'
import type { Evento } from '../log/eventos'
import { posicaoProvavel } from '../music/braco'
import { ouvidoDe, type Chart, type ChartEvent } from '../music/chart'
import { NOTES } from '../music/theory'
import type { Mode } from '../tipos/modo'
import { Signal } from './sinal'

const MOOD: Record<Verdict, number> = { otimo: 0.05, bom: 0.02, erro: -0.08 }
const BANDA = 0.75
/** Pelo microfone a banda baixa, para o app não avaliar a si mesmo. */
const BANDA_BAIXA = 0.4

export type Ajustes = { modo: Mode; cabo: boolean; velocidade: number; repetir: boolean; guia: boolean; bateria: boolean; clique: boolean }
/** Tudo que a sessão usa do mundo. No app são o motor de som, o microfone e o registro; no teste, peças de mentira. */
export type Fora = {
  /** Também é o relógio: `som.now` diz em que ponto da música estamos. */
  som: Som & { readonly latency: number; setDrumVolume: (v: number) => void }
  entrada: { listen: (onFrame: (f: MicFrame) => void, onPerda: () => void) => Promise<() => void> }
  registro: { ev: (e: Evento) => void; novaTentativa: () => string }
  /** Hora do computador, em ms, só para dizer no registro quanto a tentativa durou. */
  agora: () => number
  /** Perguntado na hora de registrar: o nome só aparece depois que a entrada abre. */
  nomeDaEntrada: () => string
  avisos: {
    /** A música vai começar agora, com a entrada já aberta. */
    comecou: () => void
    /** A pessoa está treinando, mesmo sem tocar na tela. */
    atividade: () => void
    evento: (i: number) => void
    toca: (notas: ChartEvent['notes']) => void
    erra: (corda: number, casa: number | null) => void
  }
}
/** A gravação da música. Cada velocidade precisa ser preparada antes de tocar. */
export type Gravada = Faixa & {
  /** Devolve falso se outra velocidade foi pedida no caminho. */
  prepara: (velocidade: number) => Promise<boolean>
  /** No microfone aberto ela baixa junto com a banda. */
  abafa: (sim: boolean) => void
}
export type Resultado = { score: number | null; spot: Spot | null; mudo?: boolean; puladas?: number }
/** O que a tela mostra. Troca de objeto a cada mudança, e só quando algo mudou. */
export type Painel = {
  tocando: boolean
  /** A gravação está chegando ou sendo esticada para a velocidade pedida. */
  preparando: boolean
  /** Contagem de entrada; 0 quando a música já entrou. */
  contagem: number
  /** Último evento que passou; -1 antes do primeiro. */
  indice: number
  placar: Tally
  /** Resposta de cada nota até aqui. */
  respostas: (Outcome | undefined)[]
  /** Ânimo do público, de 0 a 1. */
  publico: number
  resultado: Resultado | null
  erro: string
  /** O que faltou para tocar, quando há `erro`: a tela oferece uma saída para cada um. */
  falta: 'entrada' | 'gravacao'
  /** Última tentativa, para ligar a autoavaliação a ela no registro. */
  tentativa: string
}
const ZERADO = { placar: EMPTY_TALLY, respostas: [], publico: 0.5, resultado: null }

/** Primeiro evento a partir de um tempo. Sem nenhum, devolve o total de eventos. */
const primeiro = (chart: Chart, tempo: number) => {
  const i = chart.events.findIndex((e) => e.beat >= tempo - 1e-6)
  return i < 0 ? chart.events.length : i
}
/** O mesmo, para mostrar na tela: depois do último, fica nele. */
const mostra = (chart: Chart, tempo: number) => Math.min(chart.events.length - 1, primeiro(chart, tempo))

/** Tocar um chart, do começar ao resultado: abre a entrada, liga a banda, avalia e registra. Não conhece a tela. */
export class Sessao {
  /** Posição em tempos e, na contagem de entrada, o ponto de onde a música vai largar. */
  readonly posicao = new Signal<[number, number]>()
  /** Resposta de uma nota. `(-1, null)` manda limpar as que estão na pista. */
  readonly resposta = new Signal<[number, Outcome | null]>()
  private painel: Painel = { ...ZERADO, tocando: false, preparando: false, contagem: 0, indice: -1, erro: '', falta: 'entrada', tentativa: '' }
  private assinantes = new Set<() => void>()
  private ajustes: Ajustes | null = null
  private banda: Transport | null = null
  private gravacao: Gravada | undefined
  private juiz: Judge | null = null
  private fechaEntrada: (() => void) | null = null
  private aberta: { tid: string; t0: number } | null = null
  /** Muda a cada começo e a cada parada: quem esperou a entrada abrir confere se ainda é a sua vez. */
  private vez = 0
  /** Atraso do aparelho já aprendido: vale para a próxima volta no mesmo modo. */
  private atraso: { modo: Mode; s: number } | null = null
  /** De onde a música larga, em tempos. */
  private inicio = 0
  /** Largada ou evento e volta do quadro anterior. */
  private visto: { em: number; volta: number } | null = null

  constructor(private fora: Fora, private chart: Chart) {}

  assina = (f: () => void) => {
    this.assinantes.add(f)
    return () => void this.assinantes.delete(f)
  }
  le = () => this.painel
  private muda(p: Partial<Painel>) {
    if ((Object.keys(p) as (keyof Painel)[]).every((k) => Object.is(p[k], this.painel[k]))) return
    this.painel = { ...this.painel, ...p }
    this.assinantes.forEach((f) => f())
  }

  /** Outra música, ou outra versão dela: recomeça do zero. Com `gravacao`, o chart traz as `marcas` dela. */
  troca(chart: Chart, gravacao?: Gravada) {
    // Para a que estava tocando antes de esquecer dela.
    this.interrompe()
    this.chart = chart
    this.gravacao = gravacao
    this.inicio = 0
    this.muda({ erro: '' })
    this.rebobina()
    this.limpa()
  }
  /** Os interruptores valem na hora, com a música tocando. */
  ajusta(a: Ajustes) {
    this.ajustes = a
    if (this.banda) Object.assign(this.banda.o, { guide: a.guia && (a.modo !== 'mic' || a.cabo), drums: a.bateria, click: a.clique })
  }
  acelera(velocidade: number) {
    const { banda, gravacao, chart, vez } = this
    if (!gravacao || !banda?.playing) return banda?.setSpeed(velocidade)
    // A velocidade antiga segue até a nova ficar pronta, e a nova entra no começo do compasso.
    this.muda({ preparando: true })
    void gravacao.prepara(velocidade).catch(() => false).then((foi) => {
      if (!foi || vez !== this.vez) return
      this.muda({ preparando: false })
      const compasso = Math.floor(Math.max(banda.from, banda.beat) / chart.meter) * chart.meter
      banda.setSpeed(velocidade)
      this.vai(compasso % chart.beats)
    })
  }

  /** `trecho` são os compassos [de, até) da música, quando o chart é só um pedaço. */
  async comeca(a: Ajustes, trecho?: [number, number]) {
    // Nunca duas bandas ao mesmo tempo: o que estiver tocando ou abrindo para aqui.
    this.interrompe()
    const vez = ++this.vez
    const { chart } = this
    const { som, entrada, registro, avisos } = this.fora
    this.ajustes = a
    this.muda({ erro: '' })
    this.limpa()
    som.start()
    const { modo } = a
    let ouve: ((f: MicFrame) => void) | null = null
    if (modo === 'mic') {
      try {
        const fecha = await entrada.listen((f) => {
          if (f.onset) avisos.atividade()
          ouve?.(f)
        }, () => {
          if (vez !== this.vez) return
          this.rebobina()
          this.muda({ erro: 'A entrada de áudio foi desconectada. Ligue o cabo e toque de novo.', falta: 'entrada' })
        })
        // A pessoa pode ter saído da tela enquanto o navegador pedia permissão.
        if (vez !== this.vez) return fecha()
        this.fechaEntrada = fecha
      } catch (e) {
        if (vez !== this.vez) return
        // Tocar sem avaliar pareceria que o app está ouvindo. Para, explica, e quem decide como seguir é a pessoa.
        return this.muda({ erro: micError(e), falta: 'entrada' })
      }
    }
    let { velocidade } = a
    const { gravacao } = this
    if (gravacao) {
      this.muda({ preparando: true })
      try {
        // A pessoa pode mudar a velocidade enquanto espera.
        do {
          velocidade = this.ajustes.velocidade
          await gravacao.prepara(velocidade)
          if (vez !== this.vez) return
        } while (velocidade !== this.ajustes.velocidade)
      } catch {
        if (vez !== this.vez) return
        this.interrompe()
        this.muda({ erro: 'Não consegui abrir a gravação. Dá para tocar com a banda do app no lugar dela.', falta: 'gravacao' })
        return
      }
      this.muda({ preparando: false })
    }
    // Só agora: o pedido de permissão do microfone derrubaria a tela cheia.
    avisos.comecou()
    // No microfone, a guia fica muda e a banda baixa. No cabo não precisa.
    const aberto = modo === 'mic' && !a.cabo
    som.setDrumVolume(aberto ? BANDA_BAIXA : BANDA)
    gravacao?.abafa(aberto)
    const avalia = modo !== 'livre'
    const banda = (this.banda = new Transport({
      chart, gravacao, speed: velocidade, loop: a.repetir && !avalia, guide: a.guia && !aberto, drums: a.bateria, click: a.clique,
      onEnd: () => this.acabou(modo),
    }, som))
    const tid = registro.novaTentativa()
    this.muda({ tentativa: tid })
    const ouvido = ouvidoDe(chart)
    this.juiz = avalia
      ? new Judge(ouvido.events, (i) => banda.timeOf(chart.events[i].beat), (i, o) => this.respondeu(i, o, { tid, modo, compasso: trecho?.[0] ?? 0 }),
        this.atraso?.modo === modo ? this.atraso.s : som.latency)
      : null
    if (modo === 'mic') {
      ouve = (f) => {
        if (!this.juiz || !banda.playing || banda.beat < banda.from - 0.5) return
        if (f.onset) this.juiz.onset(f.at - ONSET_BACK)
        this.juiz.hear(f.samples, f.rate * ouvido.taxa, f.at)
        this.juiz.expire(f.at, 0.42)
      }
    }
    this.aberta = { tid, t0: this.fora.agora() }
    registro.ev({
      tipo: 'tentativa', tid, estilo: chart.kind, modo, bpm: chart.bpm, velocidade, compassos: chart.beats / chart.meter, eventos: chart.events.length,
      ...(trecho ? { trecho } : {}), repetir: banda.o.loop, guia: banda.o.guide, bateria: a.bateria, clique: a.clique,
      // O nome de um fone pode trazer o nome da pessoa; o da pedaleira ou placa interessa.
      entrada: a.cabo ? this.fora.nomeDaEntrada() : '', cabo: a.cabo, latencia: som.latency,
    })
    if (this.inicio) this.juiz?.vai(primeiro(chart, this.inicio))
    this.visto = null
    banda.play(this.inicio)
    // O que a pessoa mexeu enquanto a entrada abria.
    this.ajusta(this.ajustes)
    this.muda({ tocando: true })
  }

  /** Para e volta para onde largou. */
  rebobina() {
    this.interrompe()
    this.muda({ indice: this.inicio ? mostra(this.chart, this.inicio) : -1 })
    // As cores da volta que passou não podem ficar na pista parada.
    this.resposta.emit(-1, null)
    this.posicao.emit(this.inicio, 0)
  }
  /** A pessoa diz que terminou: volta ao começo e pede a opinião dela. */
  termina() {
    this.inicio = 0
    this.rebobina()
    this.muda({ resultado: { score: null, spot: null } })
  }
  /** Para onde estiver, sem arrumar a tela. Serve para sair dela. */
  interrompe() {
    this.fechaTentativa(false)
    this.vez++
    this.banda?.stop()
    this.fechaEntrada?.()
    this.fechaEntrada = null
    this.fora.som.setDrumVolume(BANDA)
    this.muda({ tocando: false, preparando: false, contagem: 0 })
  }

  /** Leva a música para um tempo. Tocando, larga dali com contagem; parada, é dali que ela começa. */
  vai(tempo: number) {
    const { chart, banda, juiz } = this
    const para = Math.min(Math.max(0, tempo), Math.max(0, chart.beats - 1))
    this.inicio = para
    if (banda?.playing) {
      banda.stop()
      if (juiz) {
        juiz.vai(primeiro(chart, para))
        this.muda({ placar: juiz.tally, respostas: [...juiz.outcomes] })
      }
      this.resposta.emit(-1, null)
      banda.play(para)
    } else {
      this.muda({ indice: para ? mostra(chart, para) : -1 })
      this.posicao.emit(para, 0)
    }
    if (chart.events.length) this.fora.avisos.evento(mostra(chart, para))
  }

  /** Uma batida no ritmo, na tela ou no teclado. */
  bate() {
    if (this.banda?.playing) this.juiz?.tap(this.fora.som.now)
  }

  /** A tela chama a cada quadro enquanto toca. Só lê o relógio: a avaliação não depende de quantos quadros saem. */
  quadro() {
    const { chart, banda } = this
    const { avisos, som } = this.fora
    if (!banda?.playing) return
    avisos.atividade()
    const beat = banda.beat
    const entrada = beat < banda.from
    const volta = Math.max(0, Math.floor(beat / chart.beats))
    const local = beat < 0 ? beat : beat - volta * chart.beats
    this.posicao.emit(beat >= chart.beats && !banda.o.loop ? chart.beats : local, entrada ? banda.from : 0)
    this.muda({ contagem: entrada ? Math.min(chart.meter, chart.meter + Math.floor(beat - banda.from) + 1) : 0 })
    if (this.ajustes?.modo === 'toque') this.juiz?.expire(som.now)
    let i = -1
    if (!entrada) for (let k = 0; k < chart.events.length && chart.events[k].beat <= local + 0.02; k++) i = k
    // Na contagem, cada largada tem o seu número: voltar duas vezes seguidas também atualiza a tela.
    const em = entrada ? -1 - banda.from : i
    if (this.visto?.em === em && this.visto.volta === volta) return
    this.visto = { em, volta }
    this.muda({ indice: entrada && banda.from ? mostra(chart, banda.from) : i })
    if (i < 0) return
    avisos.toca(chart.events[i].notes)
    avisos.evento(i)
  }

  private limpa() {
    this.muda(ZERADO)
    this.resposta.emit(-1, null)
  }

  private respondeu(i: number, o: Outcome, { tid, modo, compasso }: { tid: string; modo: Mode; compasso: number }) {
    const { chart, juiz, banda } = this
    const { registro, avisos } = this.fora
    this.resposta.emit(i, o)
    const e = chart.events[i]
    // Vermelho na guitarra: a corda que falhou no acorde, ou onde a nota trocada fica.
    if (o.deslize) avisos.erra(6 - o.deslize.corda, null)
    else if (o.motivo === 'nota' && o.soou && e.notes.length === 1) {
      const onde = posicaoProvavel(NOTES.indexOf(o.soou), e.notes[0])
      if (onde) avisos.erra(onde.string, onde.fret)
    }
    registro.ev({
      tipo: 'nota', tid, i, tempo: e.beat, compasso: Math.floor(e.beat / chart.meter) + compasso, v: o.v, motivo: o.motivo, soou: o.soou, desvio: o.ms, deslize: o.deslize,
      alvo: { acorde: e.chord, notas: e.notes.map((n) => ({ corda: n.string, casa: n.fret, dedo: n.finger })), tecnica: e.tech, palhetada: e.stroke },
      anterior: chart.events[i - 1]?.chord, bpm: Math.round(chart.bpm * banda!.o.speed), modo, ouvindo: juiz!.awake,
    })
    this.muda({ placar: juiz!.tally, respostas: [...juiz!.outcomes], publico: Math.min(1, Math.max(0, this.painel.publico + MOOD[o.v])) })
  }

  private acabou(modo: Mode) {
    const { chart, juiz } = this
    juiz?.expire(Infinity)
    const mudo = !!juiz && !juiz.awake
    if (juiz && !mudo) this.atraso = { modo, s: juiz.delay }
    const resultado: Resultado = {
      score: juiz ? juiz.score : null,
      spot: juiz ? worstSpot(chart.events, juiz.outcomes, chart.meter, chart.beats / chart.meter) : null,
      mudo, puladas: juiz?.puladas ?? 0,
    }
    this.fechaTentativa(true)
    this.inicio = 0
    this.rebobina()
    this.muda({ resultado })
  }

  /** Fecha a tentativa no registro. Parar no meio também conta: desistir é informação. */
  private fechaTentativa(completa: boolean) {
    const a = this.aberta
    if (!a) return
    this.aberta = null
    const j = this.juiz
    const { otimo, bom, erro, melhor } = j?.tally ?? EMPTY_TALLY
    this.fora.registro.ev({ tipo: 'fim', tid: a.tid, completa, nota: j?.awake ? j.score : null, otimo, bom, erro, sequencia: melhor, ms: this.fora.agora() - a.t0 })
  }
}
