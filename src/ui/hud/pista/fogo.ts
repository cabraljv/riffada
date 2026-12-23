type Particula = { x: number; y: number; vx: number; vy: number; idade: number; dura: number; r: number; cor: string }
/** Um trecho de borda que queima. `peso` é a força do fogo ali. */
export type Brasa = { de: [number, number]; ate: [number, number]; peso: number }

const CALOR = ['#fff0a8', '#ffb02e', '#ff5a1f', '#b3201a']
const MAX_CHAMAS = 900
const entre = (a: number, b: number) => a + Math.random() * (b - a)

const manchas = new Map<string, HTMLCanvasElement>()
/** Mancha de luz pronta: desenhar centenas de gradientes por quadro pesaria. */
function mancha(cor: string) {
  const pronta = manchas.get(cor)
  if (pronta) return pronta
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const luz = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  luz.addColorStop(0, cor)
  luz.addColorStop(0.35, `${cor}99`)
  luz.addColorStop(1, `${cor}00`)
  g.fillStyle = luz
  g.fillRect(0, 0, 64, 64)
  manchas.set(cor, c)
  return c
}

/** Fogo da sequência em cheio e faíscas de cada acerto. Só enfeite: quem decide se está aceso é a contagem do juiz. */
export class Fogo {
  /** De 0 (apagado) a 1. Sobe e desce aos poucos. */
  forca = 0
  chamas: Particula[] = []
  faiscas: Particula[] = []

  get vivo() {
    return this.forca > 0 || this.chamas.length > 0 || this.faiscas.length > 0
  }

  apaga() {
    this.forca = 0
    this.chamas = []
    this.faiscas = []
  }

  /** Avança `dt` segundos. Com `parado`, o fogo é só um brilho nas bordas, para quem prefere menos movimento. */
  anda(dt: number, aceso: boolean, brasas: Brasa[], H: number, parado = false) {
    this.forca = Math.min(1, Math.max(0, this.forca + (aceso ? dt / 0.5 : -dt / 0.4)))
    const move = (p: Particula) => {
      p.idade += dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      return p.idade < p.dura
    }
    this.chamas = this.chamas.filter(move)
    for (const p of this.faiscas) p.vy += H * 2.2 * dt
    this.faiscas = this.faiscas.filter(move)
    if (parado || !aceso) return
    for (const { de, ate, peso } of brasas) {
      const n = Math.hypot(ate[0] - de[0], ate[1] - de[1]) / H * 260 * peso * this.forca * dt
      for (let k = Math.floor(n + Math.random()); k > 0 && this.chamas.length < MAX_CHAMAS; k--) {
        const t = Math.random()
        this.chamas.push({
          x: de[0] + (ate[0] - de[0]) * t, y: de[1] + (ate[1] - de[1]) * t,
          vx: entre(-0.05, 0.05) * H, vy: -entre(0.1, 0.42) * H * peso, idade: 0, dura: entre(0.35, 0.85), r: entre(0.035, 0.085) * H * peso, cor: '',
        })
      }
    }
  }

  /** Estoura no ponto onde a nota foi tocada. */
  estoura(x: number, y: number, H: number, cor: string, quantas: number) {
    for (let k = 0; k < quantas; k++) {
      const a = entre(-Math.PI * 1.1, Math.PI * 0.1)
      const v = entre(0.3, 1.1) * H
      const [vx, vy] = [Math.cos(a) * v, Math.sin(a) * v]
      // Já nasce um pouco longe do centro: todas juntas no mesmo ponto virariam um borrão em cima da nota.
      this.faiscas.push({ x: x + vx * 0.06, y: y + vy * 0.06, vx, vy, idade: 0, dura: entre(0.22, 0.5), r: entre(0.004, 0.009) * H, cor: k % 3 ? cor : CALOR[0] })
    }
  }

  /** Vai atrás das notas: o fogo não pode esconder o que vem para tocar. */
  desenhaChamas(g: CanvasRenderingContext2D, brasas: Brasa[], H: number) {
    if (!this.forca && !this.chamas.length) return
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.lineCap = 'round'
    for (const { de, ate, peso } of brasas) {
      for (const [w, a] of [[0.09, 0.14], [0.045, 0.25], [0.012, 0.8]]) {
        g.globalAlpha = a * this.forca * peso
        g.strokeStyle = w < 0.02 ? CALOR[1] : CALOR[2]
        g.lineWidth = w * H
        g.beginPath()
        g.moveTo(...de)
        g.lineTo(...ate)
        g.stroke()
      }
    }
    for (const p of this.chamas) {
      const t = p.idade / p.dura
      const r = p.r * (1 - t * 0.65)
      g.globalAlpha = (1 - t) * 0.5
      g.drawImage(mancha(CALOR[Math.min(3, Math.floor(t * 4))]), p.x - r, p.y - r * 2, r * 2, r * 4)
    }
    g.restore()
  }

  desenhaFaiscas(g: CanvasRenderingContext2D) {
    if (!this.faiscas.length) return
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.lineCap = 'round'
    for (const p of this.faiscas) {
      g.globalAlpha = 1 - p.idade / p.dura
      g.strokeStyle = p.cor
      g.lineWidth = p.r
      g.beginPath()
      g.moveTo(p.x, p.y)
      g.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035)
      g.stroke()
    }
    g.restore()
  }
}
