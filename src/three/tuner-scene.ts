import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { disposeTree } from './geometry'
import { BUTTON_Z, stringAt, STRING_COLORS, buildTagima } from './tagima'

/** Onde cada coisa do 3D caiu na tela, em pixels, para o desenho de cima encaixar. */
export type Match = { w: number; h: number; u: number; pegs: { x: number; y: number }[]; strings: { x: number; y: number; turn: number }[] }
type SyncState = { string: number; done: boolean[]; active: boolean; hit: boolean }

const GREEN = '#2cc5a5'
/** Início do leque, logo depois da pestana. */
const FAN_X = 0.42

/** Câmera parada: enquadra a mão inteira e um bom pedaço das cordas. */
function camera(w: number, h: number, side = 1): THREE.PerspectiveCamera {
  const c = new THREE.PerspectiveCamera(22, w / h, 0.1, 60)
  const v = Math.tan((c.fov / 2) * (Math.PI / 180))
  const [x0, x1] = w > h ? [-4.75, 3.5] : [-4.65, 2.05]
  const dist = Math.max((x1 - x0) / 2 / (v * c.aspect), 2.15 / v)
  const [cx, cy, pitch, yaw] = [(x0 + x1) / 2, -0.18, -0.34, -0.1]
  c.position.set(side * (cx + Math.sin(yaw) * Math.cos(pitch) * dist), cy + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist)
  c.lookAt(side * cx, cy, 0)
  c.updateMatrixWorld()
  return c
}

/** Vale mesmo sem WebGL: a conta é só da câmera. Canhoto vê tudo espelhado. */
export function layoutHead(w: number, h: number, leftHanded: boolean): Match {
  const c = camera(w, h)
  const project = (x: number, y: number, z: number) => {
    const p = new THREE.Vector3(x, y, z).project(c)
    const px = ((p.x + 1) / 2) * w
    return { x: leftHanded ? w - px : px, y: ((1 - p.y) / 2) * h }
  }
  return {
    w, h,
    u: Math.abs(project(1, 0, 0).x - project(0, 0, 0).x),
    pegs: BUTTON_Z.map((b) => project(b.x, b.y - 0.5, -0.6)),
    strings: STRING_COLORS.map((_, i) => {
      const a = project(FAN_X, stringAt(i, FAN_X), 0.08)
      const b = project(3, stringAt(i, 3), 0.08)
      return { ...a, turn: (Math.atan2(b.y - a.y, Math.abs(b.x - a.x)) * 180) / Math.PI }
    }),
  }
}

export class TunerScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private rootMidi = new THREE.Group()
  private cam = camera(16, 9)
  private model = buildTagima()
  private raf = 0
  private before = 0
  private level = 0
  private target = 0
  private state: SyncState = { string: 0, done: Array(6).fill(false), active: true, hit: false }
  private size = [0, 0]

  constructor(private canvas: HTMLCanvasElement, private still: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.autoUpdate = false
    const pm = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture
    this.scene.environmentIntensity = 0.55
    // De frente, o metal refletiria a lâmpada do teto e viraria um borrão branco.
    this.scene.environmentRotation.set(-0.9, 0.5, 0)
    pm.dispose()
    const key = new THREE.DirectionalLight('#ffe6c4', 1.55)
    key.position.set(-7, 6, 5)
    key.target.position.set(-1, 0, 0)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 4, bottom: -4, near: 1, far: 18 })
    key.shadow.bias = -0.0006
    key.shadow.normalBias = 0.012
    key.shadow.radius = 5
    const purple = new THREE.DirectionalLight('#8f6bff', 3)
    purple.position.set(7, -5, 3)
    const warm = new THREE.DirectionalLight('#ff7a3c', 1.3)
    warm.position.set(-8, -2, 2)
    // As luzes vão junto: para canhoto espelha tudo, e a guitarra continua iluminada do mesmo lado.
    this.rootMidi.add(this.model.group, key, key.target, purple, warm)
    this.scene.add(this.rootMidi)
    this.lettering()
    void document.fonts?.load('650 60px "Grenze Gotisch Variable"').then(() => this.lettering())
  }

  private lettering() {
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
    const mat = this.model.lettering.material as THREE.MeshBasicMaterial
    mat.map?.dispose()
    mat.map = t
    mat.needsUpdate = true
    this.wake()
  }

  resize(w: number, h: number, leftHanded: boolean) {
    if (!w || !h) return
    this.size = [w, h]
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.renderer.setSize(w, h, false)
    const side = leftHanded ? -1 : 1
    this.cam = camera(w, h, side)
    this.rootMidi.scale.x = side
    this.model.lettering.scale.x = side
    this.renderer.shadowMap.needsUpdate = true
    this.wake()
  }

  changes(e: SyncState) {
    this.state = e
    this.wake()
  }
  /** Volume da entrada, de 0 a 1. */
  hear(v: number) {
    this.target = v
    if (v > 0.12) this.wake()
  }

  private wake() {
    if (this.raf || !this.size[0]) return
    this.before = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }
  private frame = (t: number) => {
    this.raf = 0
    const dt = Math.min(0.05, (t - this.before) / 1000)
    this.before = t
    const { string, done, active, hit } = this.state
    const k = this.still ? 1 : 1 - Math.exp(-dt * 9)
    this.level += (this.target - this.level) * k
    let moves = Math.abs(this.target - this.level) > 0.01 || this.level > 0.12
    const seek = (from: number, to: number) => {
      if (Math.abs(to - from) > 0.004) moves = true
      return from + (to - from) * k
    }
    this.model.pegs.forEach((x, i) => {
      const turn = active && i === string
      const color = done[i] || (turn && hit) ? GREEN : turn ? STRING_COLORS[i] : '#000000'
      x.mat.emissive.lerp(new THREE.Color(color), k)
      x.mat.emissiveIntensity = seek(x.mat.emissiveIntensity, turn ? 0.75 : done[i] ? 0.4 : 0)
      x.group.scale.setScalar(seek(x.group.scale.x, turn ? 1.16 : 1))
    })
    this.model.strings.forEach((x, i) => {
      const turn = active && i === string
      // O metal claro lavaria a cor: a corda da vez vira a própria cor.
      x.mat.color.lerp(turn ? x.color : x.metal, k)
      x.mat.emissiveIntensity = seek(x.mat.emissiveIntensity, turn ? 0.8 + this.level * 0.4 : 0.2)
      x.amp.value = turn && !this.still ? this.level * 0.05 : 0
      x.beat.value += dt
    })
    this.renderer.render(this.scene, this.cam)
    if (moves) this.raf = requestAnimationFrame(this.frame)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.size = [0, 0]
    disposeTree(this.scene)
    this.scene.environment?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.canvas.remove()
  }
}
