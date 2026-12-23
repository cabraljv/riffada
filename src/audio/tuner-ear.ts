import { freqToMidi, TUNING } from '../music/theory'
import { rms } from './detect'

/**
 * Que nota soou, com a oitava. O ouvido do jogo compara espectros e às vezes dá o nome de um harmônico; quando há uma
 * nota só, clara, a altura medida não se engana. `exata` diz se foi este o caso.
 */
export function whatSounded(f: { samples: Float32Array; rate: number }, guess: number): { midi: number; exact: boolean } {
  const sound = hearString(f.samples, f.rate)
  return sound && sound.clarity > 0.9 ? { midi: Math.round(freqToMidi(sound.freq)), exact: true } : { midi: guess, exact: false }
}

/** O que o afinador enxerga a cada bloco da entrada de áudio. */
export type Frame = { samples: Float32Array; rate: number; onset: boolean; at: number }
export type Phase = 'tune' | 'check' | 'ready'
export type Reading = {
  phase: Phase
  /** Corda da vez, 0 = 6ª. */
  string: number
  /** Distância até a nota certa, em centésimos. null sem nota recente. */
  cents: number | null
  /** A corda está soando agora; sem isto, `cents` é a última leitura. */
  sounding: boolean
  inTune: boolean
  /** Quanto da nota firme já foi, de 0 a 1. */
  held: number
  /** Na conferência, o medidor só aparece se a corda saiu do lugar. */
  meter: boolean
  /** Cordas já resolvidas nesta volta. */
  done: boolean[]
  /** A corda da vez acabou de afinar: a tela comemora antes de passar para a próxima. */
  passed: boolean
  /** Soou uma corda que já estava pronta, e não a da vez. */
  ready: number | null
}

/** Dentro disto a corda está afinada. */
export const IN_TUNE = 6
/** Conferindo, mais folga: corda de verdade começa uns 10 centésimos acima e só assenta depois de um segundo. */
const CHECK_TOLERANCE = 14
/** Segundos de nota firme para passar de corda. */
const HOLD_TIME = 1
/** O começo da palhetada soa mais agudo e ainda traz a corda anterior. */
const ATTACK_TIME = 0.12
/** Afinando, espera mais: corda de verdade cai uns 10 centésimos logo depois do ataque, e é o som assentado que vale. */
const SETTLE_TIME = 0.3
/** Quanto a leitura pode variar e ainda contar como nota parada. */
const STEADY = 5
/** Pausa com a corda pronta na tela. Sem ela, a pessoa nem percebe que mudou e toca a mesma de novo. */
const CELEBRATE_TIME = 1.1
/** Leituras que entram na conta: perto de 0,4 s, a calma de um afinador de pedal. */
const WINDOW = 9
/** Por quanto tempo a última leitura fica na tela depois que a corda morre. */
const REMEMBER_TIME = 1.6

/**
 * Altura de uma corda (YIN), com janela maior que a do detector do jogo: aqui vale mais a precisão que a pressa.
 * Mede no maior número de períodos que couber, o que divide o erro por esse número.
 */
export function hearString(x: Float32Array, rate: number): { freq: number; clarity: number } | null {
  const maxLag = Math.floor(rate / 55)
  const minLag = Math.floor(rate / 750)
  const w = Math.min(4096, x.length - maxLag - 1)
  const from = x.length - w - maxLag - 1
  let media = 0
  for (let i = from; i < x.length; i++) media += x[i]
  media /= x.length - from
  let energy = 0
  for (let i = from; i < x.length; i++) energy += (x[i] - media) ** 2
  // Guitarra de captador fraco, direto na placa, chega bem baixa. Quem separa nota de chiado é a clareza.
  if (Math.sqrt(energy / (x.length - from)) < 0.0008) return null
  const raw = new Float32Array(maxLag + 1)
  const d = new Float32Array(maxLag + 1)
  let running = 0
  d[0] = 1
  for (let lag = 1; lag <= maxLag; lag++) {
    let acc = 0
    for (let i = from; i < from + w; i++) {
      const diff = x[i] - x[i + lag]
      acc += diff * diff
    }
    raw[lag] = acc
    running += acc
    d[lag] = running ? (acc * lag) / running : 1
  }
  let minor = 1
  for (let i = minLag; i < maxLag; i++) minor = Math.min(minor, d[i])
  if (minor > 0.25) return null
  // O primeiro vale quase tão fundo quanto o mais fundo: os seguintes são só múltiplos do período.
  let lag = -1
  for (let i = minLag; i < maxLag; i++) {
    if (d[i] > minor + 0.08 || d[i] > d[i + 1] || d[i] > d[i - 1]) continue
    lag = i
    break
  }
  if (lag < 1) return null
  const refine = (i: number) => {
    const [a, b, c] = [raw[i - 1], raw[i], raw[i + 1]]
    const den = a - 2 * b + c
    return i + (den > 0 ? (0.5 * (a - c)) / den : 0)
  }
  let period = refine(lag)
  for (let k = 2; (k + 0.1) * period < maxLag - 1; k++) {
    let i = Math.round(k * period)
    while (i > 1 && raw[i - 1] < raw[i]) i--
    while (i < maxLag - 1 && raw[i + 1] < raw[i]) i++
    const p = refine(i) / k
    if (Math.abs(p / period - 1) > 0.01) break
    period = p
  }
  return { freq: rate / period, clarity: 1 - minor }
}

/** Força de uma frequência no trecho (Goertzel). */
function strength(x: Float32Array, rate: number, f: number): number {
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
export function isHarmonic(x: Float32Array, rate: number, freq: number): boolean {
  const s = x.subarray(-4096)
  return Math.max(strength(s, rate, freq / 3), strength(s, rate, (freq * 2) / 3)) > strength(s, rate, freq) * 0.06
}

/** Centésimos até a nota da corda. Uma oitava acima também vale: é o harmônico da casa 12, ou o detector ouvindo só ele. */
export function centsTo(freq: number, midi: number): number {
  const c = (freqToMidi(freq) - midi) * 100
  for (const octave of [1200, -1200]) if (Math.abs(c - octave) < 120) return c - octave
  return c
}

/**
 * Afina uma corda por vez, da 6ª à 1ª, e passa sozinho quando a nota firma. No fim pede as seis de novo:
 * esticar uma corda afrouxa as outras.
 */
export class TunerEar {
  private phase: Phase = 'tune'
  private string = 0
  private done = Array<boolean>(6).fill(false)
  private meter = true
  private recent: number[] = []
  private cents: number | null = null
  private seenAt = -Infinity
  private readAt = -Infinity
  private attackAt = -Infinity
  private held = 0
  private offTime = 0
  private deaf = -Infinity
  /** Volume do que sobra quando ninguém toca. Captador perto da tomada zumbe em 60 Hz, que é uma nota limpa e constante. */
  private floor = 0.0015
  private other = -1
  private movesOnAt: number | null = null
  private ready: number | null = null
  private switching = 0
  /** Depois de passar de corda, a anterior continua soando: não é a nova desafinada. */
  private rest: number | null = null

  /** `alvo` é a nota de cada corda solta. Com `confere`, basta tocar as seis: o medidor só abre na que estiver fora. */
  constructor(private target: number[] = TUNING, check = false) {
    if (!check) return
    this.phase = 'check'
    this.meter = false
  }

  get state(): Reading {
    const { phase, string, cents, meter } = this
    return { phase, string, cents, meter, held: this.held, done: [...this.done], passed: this.movesOnAt !== null, ready: this.ready, sounding: cents !== null && this.readAt - this.seenAt < 0.25, inTune: cents !== null && Math.abs(cents) <= IN_TUNE }
  }

  /** Vai direto para uma corda. Quem escolhe a corda quer afinar, não conferir. */
  pick(string: number) {
    this.phase = 'tune'
    this.done[string] = false
    this.goTo(string, true)
  }
  restart() {
    this.phase = 'tune'
    this.done.fill(false)
    this.goTo(0, true)
  }
  /** O app vai tocar uma nota e não pode ouvir a si mesmo. */
  ignoreUntil(until: number) {
    this.deaf = until
    this.clear()
  }

  /**
   * A pessoa tocou outra corda que ainda falta: vai com ela, em vez de insistir na da vez. Corda já feita não conta,
   * porque uma corda muito frouxa soa como a de cima dela.
   */
  private follow(freq: number, dt: number, f: Frame): boolean {
    let other = Math.abs(centsTo(freq, this.target[this.string])) < 150 ? -1 : this.target.findIndex((m, i) => i !== this.string && !this.done[i] && Math.abs(centsTo(freq, m)) < 60)
    if (other >= 4 && isHarmonic(f.samples, f.rate, freq)) other = -1
    this.switching = other >= 0 && other === this.other ? this.switching + dt : 0
    this.other = other
    if (this.switching < (this.meter ? 0.3 : 0.12)) return false
    this.goTo(other, this.phase === 'tune')
    return true
  }
  private clear() {
    this.other = -1
    this.ready = this.movesOnAt = null
    this.switching = 0
    this.recent = []
    this.cents = null
    this.held = this.offTime = 0
  }
  private goTo(string: number, meter: boolean) {
    this.string = string
    this.meter = meter
    this.clear()
  }
  private advanceTimer() {
    this.done[this.string] = true
    this.rest = this.target[this.string]
    const missing = [1, 2, 3, 4, 5].map((n) => (this.string + n) % 6).find((i) => !this.done[i])
    if (missing !== undefined) return this.goTo(missing, this.phase === 'tune')
    if (this.phase === 'check') {
      this.phase = 'ready'
      return
    }
    this.phase = 'check'
    this.done.fill(false)
    this.goTo(0, false)
  }

  hear(f: Frame): Reading {
    if (this.phase === 'ready' || f.at < this.deaf) return this.state
    if (this.movesOnAt !== null) {
      if (f.at >= this.movesOnAt) this.advanceTimer()
      return this.state
    }
    if (f.onset) {
      this.attackAt = f.at
      this.rest = null
      this.recent = []
    }
    // Dois blocos por leitura bastam para o olho e poupam o processador.
    const passed = f.at - this.readAt
    if (passed < 0.04) return this.state
    this.readAt = f.at
    if (f.at - this.seenAt > REMEMBER_TIME) {
      this.cents = this.ready = null
      this.recent = []
    }
    const volume = rms(f.samples.subarray(-4096))
    this.floor = Math.min(0.0015, Math.max(volume, 0.0001), this.floor * 1.004)
    if (f.at - this.attackAt < (this.meter ? SETTLE_TIME : ATTACK_TIME) || volume < this.floor * 2.2) return this.state
    const sound = hearString(f.samples, f.rate)
    // Uma falha curta não apaga nada: a corda ainda está soando e a pessoa está com a mão na tarraxa.
    if (!sound) return this.state
    if (this.rest !== null && Math.abs(centsTo(sound.freq, this.rest)) < 80) return this.state
    const dt = Math.min(passed, 0.1)
    if (this.follow(sound.freq, dt, f)) return this.state
    let now = centsTo(sound.freq, this.target[this.string])
    if (Math.abs(now - 1902) < 60 && isHarmonic(f.samples, f.rate, sound.freq)) now -= 1902
    this.seenAt = f.at
    // Tocar de novo uma corda pronta é conferir, não é a da vez muito frouxa. Mandar apertar aqui arrebentaria a corda.
    const ready = Math.abs(now) < 150 ? -1 : this.target.findIndex((m, i) => i !== this.string && this.done[i] && Math.abs(centsTo(sound.freq, m)) < 40)
    if (ready >= 0) {
      this.clear()
      this.ready = ready
      return this.state
    }
    this.ready = null
    this.recent = [...this.recent.slice(1 - WINDOW), now]
    if (this.recent.length < 3) return this.state
    const order = [...this.recent].sort((a, b) => a - b)
    const middle = order[order.length >> 1]
    // Anda devagar até a leitura nova, menos quando ela está longe: aí é outra nota.
    const cents = (this.cents = this.cents === null || Math.abs(middle - this.cents) > 40 ? middle : this.cents + (middle - this.cents) * 0.3)
    if (Math.abs(cents) <= (this.meter ? IN_TUNE : CHECK_TOLERANCE)) {
      this.offTime = 0
      if (!this.meter) {
        this.held = Math.min(1, this.held + dt / 0.08)
        if (this.held >= 1) this.advanceTimer()
        return this.state
      }
      // Nota ainda escorregando não conta, mesmo passando pelo lugar certo.
      if (this.recent.length < WINDOW - 2 || order[order.length - 1] - order[0] > STEADY) return this.state
      this.held = Math.min(1, this.held + dt / HOLD_TIME)
      if (this.held >= 1) this.movesOnAt = f.at + CELEBRATE_TIME
    } else {
      // Sair por pouco só devolve um tanto: recomeçar do zero a cada tremida cansa.
      this.held = Math.abs(cents) > IN_TUNE * 2 ? 0 : Math.max(0, this.held - dt * 2)
      // Longe demais é outra corda, não esta desafinada.
      if (!this.meter && Math.abs(cents) < 250 && (this.offTime += dt) > 0.6) this.meter = true
    }
    return this.state
  }
}
