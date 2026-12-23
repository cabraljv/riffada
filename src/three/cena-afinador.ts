import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { disposeTree } from './geometry'
import { BORBOLETA, cordaEm, CORES_CORDA, montaTagima } from './tagima'

/** Onde cada coisa do 3D caiu na tela, em pixels, para o desenho de cima encaixar. */
export type Mapa = { w: number; h: number; u: number; tarraxas: { x: number; y: number }[]; cordas: { x: number; y: number; giro: number }[] }
type Estado = { corda: number; feitas: boolean[]; ativa: boolean; certa: boolean }

const VERDE = '#2cc5a5'
/** Início do leque, logo depois da pestana. */
const LEQUE_X = 0.42

/** Câmera parada: enquadra a mão inteira e um bom pedaço das cordas. */
function camera(w: number, h: number, lado = 1): THREE.PerspectiveCamera {
  const c = new THREE.PerspectiveCamera(22, w / h, 0.1, 60)
  const v = Math.tan((c.fov / 2) * (Math.PI / 180))
  const [x0, x1] = w > h ? [-4.75, 3.5] : [-4.65, 2.05]
  const dist = Math.max((x1 - x0) / 2 / (v * c.aspect), 2.15 / v)
  const [cx, cy, pitch, yaw] = [(x0 + x1) / 2, -0.18, -0.34, -0.1]
  c.position.set(lado * (cx + Math.sin(yaw) * Math.cos(pitch) * dist), cy + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist)
  c.lookAt(lado * cx, cy, 0)
  c.updateMatrixWorld()
  return c
}

/** Vale mesmo sem WebGL: a conta é só da câmera. Canhoto vê tudo espelhado. */
export function mapeia(w: number, h: number, canhoto: boolean): Mapa {
  const c = camera(w, h)
  const em = (x: number, y: number, z: number) => {
    const p = new THREE.Vector3(x, y, z).project(c)
    const px = ((p.x + 1) / 2) * w
    return { x: canhoto ? w - px : px, y: ((1 - p.y) / 2) * h }
  }
  return {
    w, h,
    u: Math.abs(em(1, 0, 0).x - em(0, 0, 0).x),
    tarraxas: BORBOLETA.map((b) => em(b.x, b.y - 0.5, -0.6)),
    cordas: CORES_CORDA.map((_, i) => {
      const a = em(LEQUE_X, cordaEm(i, LEQUE_X), 0.08)
      const b = em(3, cordaEm(i, 3), 0.08)
      return { ...a, giro: (Math.atan2(b.y - a.y, Math.abs(b.x - a.x)) * 180) / Math.PI }
    }),
  }
}

export class CenaAfinador {
  private renderer: THREE.WebGLRenderer
  private cena = new THREE.Scene()
  private raiz = new THREE.Group()
  private cam = camera(16, 9)
  private modelo = montaTagima()
  private raf = 0
  private antes = 0
  private som = 0
  private alvo = 0
  private estado: Estado = { corda: 0, feitas: Array(6).fill(false), ativa: true, certa: false }
  private tamanho = [0, 0]

  constructor(private canvas: HTMLCanvasElement, private parado: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.autoUpdate = false
    const pm = new THREE.PMREMGenerator(this.renderer)
    this.cena.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture
    this.cena.environmentIntensity = 0.55
    // De frente, o metal refletiria a lâmpada do teto e viraria um borrão branco.
    this.cena.environmentRotation.set(-0.9, 0.5, 0)
    pm.dispose()
    const chave = new THREE.DirectionalLight('#ffe6c4', 1.55)
    chave.position.set(-7, 6, 5)
    chave.target.position.set(-1, 0, 0)
    chave.castShadow = true
    chave.shadow.mapSize.set(2048, 2048)
    Object.assign(chave.shadow.camera, { left: -6, right: 6, top: 4, bottom: -4, near: 1, far: 18 })
    chave.shadow.bias = -0.0006
    chave.shadow.normalBias = 0.012
    chave.shadow.radius = 5
    const roxa = new THREE.DirectionalLight('#8f6bff', 3)
    roxa.position.set(7, -5, 3)
    const quente = new THREE.DirectionalLight('#ff7a3c', 1.3)
    quente.position.set(-8, -2, 2)
    // As luzes vão junto: para canhoto espelha tudo, e a guitarra continua iluminada do mesmo lado.
    this.raiz.add(this.modelo.grupo, chave, chave.target, roxa, quente)
    this.cena.add(this.raiz)
    this.letreiro()
    void document.fonts?.load('650 60px "Grenze Gotisch Variable"').then(() => this.letreiro())
  }

  private letreiro() {
    const c = document.createElement('canvas')
    c.width = 768
    c.height = 256
    const g = c.getContext('2d')!
    g.fillStyle = '#1c120a'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '650 190px "Grenze Gotisch Variable", serif'
    g.fillText('TG-510', 384, 128)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    const mat = this.modelo.letreiro.material as THREE.MeshBasicMaterial
    mat.map?.dispose()
    mat.map = t
    mat.needsUpdate = true
    this.acorda()
  }

  medida(w: number, h: number, canhoto: boolean) {
    if (!w || !h) return
    this.tamanho = [w, h]
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.renderer.setSize(w, h, false)
    const lado = canhoto ? -1 : 1
    this.cam = camera(w, h, lado)
    this.raiz.scale.x = lado
    this.modelo.letreiro.scale.x = lado
    this.renderer.shadowMap.needsUpdate = true
    this.acorda()
  }

  muda(e: Estado) {
    this.estado = e
    this.acorda()
  }
  /** Volume da entrada, de 0 a 1. */
  ouve(v: number) {
    this.alvo = v
    if (v > 0.12) this.acorda()
  }

  private acorda() {
    if (this.raf || !this.tamanho[0]) return
    this.antes = performance.now()
    this.raf = requestAnimationFrame(this.quadro)
  }
  private quadro = (t: number) => {
    this.raf = 0
    const dt = Math.min(0.05, (t - this.antes) / 1000)
    this.antes = t
    const { corda, feitas, ativa, certa } = this.estado
    const k = this.parado ? 1 : 1 - Math.exp(-dt * 9)
    this.som += (this.alvo - this.som) * k
    let mexe = Math.abs(this.alvo - this.som) > 0.01 || this.som > 0.12
    const vai = (de: number, para: number) => {
      if (Math.abs(para - de) > 0.004) mexe = true
      return de + (para - de) * k
    }
    this.modelo.tarraxas.forEach((x, i) => {
      const vez = ativa && i === corda
      const cor = feitas[i] || (vez && certa) ? VERDE : vez ? CORES_CORDA[i] : '#000000'
      x.mat.emissive.lerp(new THREE.Color(cor), k)
      x.mat.emissiveIntensity = vai(x.mat.emissiveIntensity, vez ? 0.75 : feitas[i] ? 0.4 : 0)
      x.grupo.scale.setScalar(vai(x.grupo.scale.x, vez ? 1.16 : 1))
    })
    this.modelo.cordas.forEach((x, i) => {
      const vez = ativa && i === corda
      // O metal claro lavaria a cor: a corda da vez vira a própria cor.
      x.mat.color.lerp(vez ? x.cor : x.metal, k)
      x.mat.emissiveIntensity = vai(x.mat.emissiveIntensity, vez ? 0.8 + this.som * 0.4 : 0.2)
      x.amp.value = vez && !this.parado ? this.som * 0.05 : 0
      x.tempo.value += dt
    })
    this.renderer.render(this.cena, this.cam)
    if (mexe) this.raf = requestAnimationFrame(this.quadro)
  }

  solta() {
    cancelAnimationFrame(this.raf)
    this.tamanho = [0, 0]
    disposeTree(this.cena)
    this.cena.environment?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.canvas.remove()
  }
}
