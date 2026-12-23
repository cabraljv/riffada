import { freqToMidi, TUNING } from '../music/theory'
import { rms } from './detect'

/**
 * Que nota soou, com a oitava. O ouvido do jogo compara espectros e às vezes dá o nome de um harmônico; quando há uma
 * nota só, clara, a altura medida não se engana. `exata` diz se foi este o caso.
 */
export function oQueSoou(f: { samples: Float32Array; rate: number }, palpite: number): { midi: number; exata: boolean } {
  const som = ouveCorda(f.samples, f.rate, 1250)
  return som && som.clareza > 0.9 ? { midi: Math.round(freqToMidi(som.freq)), exata: true } : { midi: palpite, exata: false }
}

/** O que o afinador enxerga a cada bloco da entrada de áudio. */
export type Quadro = { samples: Float32Array; rate: number; onset: boolean; at: number }
export type Fase = 'afinar' | 'conferir' | 'pronta'
export type Leitura = {
  fase: Fase
  /** Corda da vez, 0 = 6ª. */
  corda: number
  /** Distância até a nota certa, em centésimos. null sem nota recente. */
  cents: number | null
  /** A corda está soando agora; sem isto, `cents` é a última leitura. */
  soando: boolean
  afinada: boolean
  /** Quanto da nota firme já foi, de 0 a 1. */
  segura: number
  /** Na conferência, o medidor só aparece se a corda saiu do lugar. */
  medidor: boolean
  /** Cordas já resolvidas nesta volta. */
  feitas: boolean[]
  /** A corda da vez acabou de afinar: a tela comemora antes de passar para a próxima. */
  passou: boolean
  /** Soou uma corda que já estava pronta, e não a da vez. */
  pronta: number | null
}

/** Dentro disto a corda está afinada. */
export const AFINADA = 6
/** Conferindo, mais folga: corda de verdade começa uns 10 centésimos acima e só assenta depois de um segundo. */
const CONFERE = 14
/** Segundos de nota firme para passar de corda. */
const FIRME = 1
/** O começo da palhetada soa mais agudo e ainda traz a corda anterior. */
const ATAQUE = 0.12
/** Afinando, espera mais: corda de verdade cai uns 10 centésimos logo depois do ataque, e é o som assentado que vale. */
const ASSENTA = 0.3
/** Quanto a leitura pode variar e ainda contar como nota parada. */
const PARADA = 5
/** Pausa com a corda pronta na tela. Sem ela, a pessoa nem percebe que mudou e toca a mesma de novo. */
const COMEMORA = 1.1
/** Leituras que entram na conta: perto de 0,4 s, a calma de um afinador de pedal. */
const JANELA = 9
/** Por quanto tempo a última leitura fica na tela depois que a corda morre. */
const LEMBRA = 1.6

/**
 * Altura de uma corda (YIN), com janela maior que a do detector do jogo: aqui vale mais a precisão que a pressa.
 * Mede no maior número de períodos que couber, o que divide o erro por esse número.
 */
export function ouveCorda(x: Float32Array, rate: number, teto = 750): { freq: number; clareza: number } | null {
  const maxLag = Math.floor(rate / 55)
  const minLag = Math.floor(rate / teto)
  const w = Math.min(4096, x.length - maxLag - 1)
  const from = x.length - w - maxLag - 1
  let media = 0
  for (let i = from; i < x.length; i++) media += x[i]
  media /= x.length - from
  let energia = 0
  for (let i = from; i < x.length; i++) energia += (x[i] - media) ** 2
  // Guitarra de captador fraco, direto na placa, chega bem baixa. Quem separa nota de chiado é a clareza.
  if (Math.sqrt(energia / (x.length - from)) < 0.0008) return null
  const bruto = new Float32Array(maxLag + 1)
  const d = new Float32Array(maxLag + 1)
  let soma = 0
  d[0] = 1
  for (let lag = 1; lag <= maxLag; lag++) {
    let acc = 0
    for (let i = from; i < from + w; i++) {
      const dif = x[i] - x[i + lag]
      acc += dif * dif
    }
    bruto[lag] = acc
    soma += acc
    d[lag] = soma ? (acc * lag) / soma : 1
  }
  let menor = 1
  for (let i = minLag; i < maxLag; i++) menor = Math.min(menor, d[i])
  if (menor > 0.25) return null
  // O primeiro vale quase tão fundo quanto o mais fundo: os seguintes são só múltiplos do período.
  let lag = -1
  for (let i = minLag; i < maxLag; i++) {
    if (d[i] > menor + 0.08 || d[i] > d[i + 1] || d[i] > d[i - 1]) continue
    lag = i
    break
  }
  if (lag < 1) return null
  const fino = (i: number) => {
    const [a, b, c] = [bruto[i - 1], bruto[i], bruto[i + 1]]
    const den = a - 2 * b + c
    return i + (den > 0 ? (0.5 * (a - c)) / den : 0)
  }
  let periodo = fino(lag)
  for (let k = 2; (k + 0.1) * periodo < maxLag - 1; k++) {
    let i = Math.round(k * periodo)
    while (i > 1 && bruto[i - 1] < bruto[i]) i--
    while (i < maxLag - 1 && bruto[i + 1] < bruto[i]) i++
    const p = fino(i) / k
    if (Math.abs(p / periodo - 1) > 0.01) break
    periodo = p
  }
  return { freq: rate / periodo, clareza: 1 - menor }
}

/** Força de uma frequência no trecho (Goertzel). */
function forca(x: Float32Array, rate: number, f: number): number {
  const k = 2 * Math.cos((2 * Math.PI * f) / rate)
  let a = 0
  let b = 0
  for (let i = 0; i < x.length; i++) {
    // A janela impede que a nota forte vaze para as frequências vizinhas.
    const c = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (x.length - 1))) + k * a - b
    b = a
    a = c
  }
  return Math.sqrt(Math.max(0, a * a + b * b - k * a * b))
}
/**
 * A 5ª corda morrendo deixa por último o 3º harmônico, que é igualzinho à 1ª solta (e a 6ª, à 2ª). Se ainda há som
 * um terço abaixo, quem está soando é a grave.
 */
export function ehHarmonico(x: Float32Array, rate: number, freq: number): boolean {
  const s = x.subarray(-4096)
  return Math.max(forca(s, rate, freq / 3), forca(s, rate, (freq * 2) / 3)) > forca(s, rate, freq) * 0.06
}

/** Centésimos até a nota da corda. Uma oitava acima também vale: é o harmônico da casa 12, ou o detector ouvindo só ele. */
export function centsAte(freq: number, midi: number): number {
  const c = (freqToMidi(freq) - midi) * 100
  for (const oitava of [1200, -1200]) if (Math.abs(c - oitava) < 120) return c - oitava
  return c
}

/**
 * Afina uma corda por vez, da 6ª à 1ª, e passa sozinho quando a nota firma. No fim pede as seis de novo:
 * esticar uma corda afrouxa as outras.
 */
export class Afinador {
  private fase: Fase = 'afinar'
  private corda = 0
  private feitas = Array<boolean>(6).fill(false)
  private medidor = true
  private ultimas: number[] = []
  private cents: number | null = null
  private visto = -Infinity
  private lido = -Infinity
  private ataque = -Infinity
  private segura = 0
  private fora = 0
  private surdo = -Infinity
  /** Volume do que sobra quando ninguém toca. Captador perto da tomada zumbe em 60 Hz, que é uma nota limpa e constante. */
  private piso = 0.0015
  private outra = -1
  private passaEm: number | null = null
  private pronta: number | null = null
  private trocando = 0
  /** Depois de passar de corda, a anterior continua soando: não é a nova desafinada. */
  private resto: number | null = null

  /** `alvo` é a nota de cada corda solta. Com `confere`, basta tocar as seis: o medidor só abre na que estiver fora. */
  constructor(private alvo: number[] = TUNING, confere = false) {
    if (!confere) return
    this.fase = 'conferir'
    this.medidor = false
  }

  get estado(): Leitura {
    const { fase, corda, cents, medidor } = this
    return { fase, corda, cents, medidor, segura: this.segura, feitas: [...this.feitas], passou: this.passaEm !== null, pronta: this.pronta, soando: cents !== null && this.lido - this.visto < 0.25, afinada: cents !== null && Math.abs(cents) <= AFINADA }
  }

  /** Vai direto para uma corda. Quem escolhe a corda quer afinar, não conferir. */
  ir(corda: number) {
    this.fase = 'afinar'
    this.feitas[corda] = false
    this.para(corda, true)
  }
  recomeca() {
    this.fase = 'afinar'
    this.feitas.fill(false)
    this.para(0, true)
  }
  /** O app vai tocar uma nota e não pode ouvir a si mesmo. */
  ignora(ate: number) {
    this.surdo = ate
    this.limpa()
  }

  /**
   * A pessoa tocou outra corda que ainda falta: vai com ela, em vez de insistir na da vez. Corda já feita não conta,
   * porque uma corda muito frouxa soa como a de cima dela.
   */
  private segue(freq: number, dt: number, f: Quadro): boolean {
    let outra = Math.abs(centsAte(freq, this.alvo[this.corda])) < 150 ? -1 : this.alvo.findIndex((m, i) => i !== this.corda && !this.feitas[i] && Math.abs(centsAte(freq, m)) < 60)
    if (outra >= 4 && ehHarmonico(f.samples, f.rate, freq)) outra = -1
    this.trocando = outra >= 0 && outra === this.outra ? this.trocando + dt : 0
    this.outra = outra
    if (this.trocando < (this.medidor ? 0.3 : 0.12)) return false
    this.para(outra, this.fase === 'afinar')
    return true
  }
  private limpa() {
    this.outra = -1
    this.pronta = this.passaEm = null
    this.trocando = 0
    this.ultimas = []
    this.cents = null
    this.segura = this.fora = 0
  }
  private para(corda: number, medidor: boolean) {
    this.corda = corda
    this.medidor = medidor
    this.limpa()
  }
  private passa() {
    this.feitas[this.corda] = true
    this.resto = this.alvo[this.corda]
    const falta = [1, 2, 3, 4, 5].map((n) => (this.corda + n) % 6).find((i) => !this.feitas[i])
    if (falta !== undefined) return this.para(falta, this.fase === 'afinar')
    if (this.fase === 'conferir') {
      this.fase = 'pronta'
      return
    }
    this.fase = 'conferir'
    this.feitas.fill(false)
    this.para(0, false)
  }

  ouve(f: Quadro): Leitura {
    if (this.fase === 'pronta' || f.at < this.surdo) return this.estado
    if (this.passaEm !== null) {
      if (f.at >= this.passaEm) this.passa()
      return this.estado
    }
    if (f.onset) {
      this.ataque = f.at
      this.resto = null
      this.ultimas = []
    }
    // Dois blocos por leitura bastam para o olho e poupam o processador.
    const passou = f.at - this.lido
    if (passou < 0.04) return this.estado
    this.lido = f.at
    if (f.at - this.visto > LEMBRA) {
      this.cents = this.pronta = null
      this.ultimas = []
    }
    const volume = rms(f.samples.subarray(-4096))
    this.piso = Math.min(0.0015, Math.max(volume, 0.0001), this.piso * 1.004)
    if (f.at - this.ataque < (this.medidor ? ASSENTA : ATAQUE) || volume < this.piso * 2.2) return this.estado
    const som = ouveCorda(f.samples, f.rate)
    // Uma falha curta não apaga nada: a corda ainda está soando e a pessoa está com a mão na tarraxa.
    if (!som) return this.estado
    if (this.resto !== null && Math.abs(centsAte(som.freq, this.resto)) < 80) return this.estado
    const dt = Math.min(passou, 0.1)
    if (this.segue(som.freq, dt, f)) return this.estado
    let agora = centsAte(som.freq, this.alvo[this.corda])
    if (Math.abs(agora - 1902) < 60 && ehHarmonico(f.samples, f.rate, som.freq)) agora -= 1902
    this.visto = f.at
    // Tocar de novo uma corda pronta é conferir, não é a da vez muito frouxa. Mandar apertar aqui arrebentaria a corda.
    const pronta = Math.abs(agora) < 150 ? -1 : this.alvo.findIndex((m, i) => i !== this.corda && this.feitas[i] && Math.abs(centsAte(som.freq, m)) < 40)
    if (pronta >= 0) {
      this.limpa()
      this.pronta = pronta
      return this.estado
    }
    this.pronta = null
    this.ultimas = [...this.ultimas.slice(1 - JANELA), agora]
    if (this.ultimas.length < 3) return this.estado
    const ordem = [...this.ultimas].sort((a, b) => a - b)
    const meio = ordem[ordem.length >> 1]
    // Anda devagar até a leitura nova, menos quando ela está longe: aí é outra nota.
    const cents = (this.cents = this.cents === null || Math.abs(meio - this.cents) > 40 ? meio : this.cents + (meio - this.cents) * 0.3)
    if (Math.abs(cents) <= (this.medidor ? AFINADA : CONFERE)) {
      this.fora = 0
      if (!this.medidor) {
        this.segura = Math.min(1, this.segura + dt / 0.08)
        if (this.segura >= 1) this.passa()
        return this.estado
      }
      // Nota ainda escorregando não conta, mesmo passando pelo lugar certo.
      if (this.ultimas.length < JANELA - 2 || ordem[ordem.length - 1] - ordem[0] > PARADA) return this.estado
      this.segura = Math.min(1, this.segura + dt / FIRME)
      if (this.segura >= 1) this.passaEm = f.at + COMEMORA
    } else {
      // Sair por pouco só devolve um tanto: recomeçar do zero a cada tremida cansa.
      this.segura = Math.abs(cents) > AFINADA * 2 ? 0 : Math.max(0, this.segura - dt * 2)
      // Longe demais é outra corda, não esta desafinada.
      if (!this.medidor && Math.abs(cents) < 250 && (this.fora += dt) > 0.6) this.medidor = true
    }
    return this.estado
  }
}
