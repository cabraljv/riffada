import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Guitar } from '../src/data/rewards'
import { FINGER_COLORS, type Marks } from '../src/three/fingers'
import { disposeTree } from '../src/three/geometry'
import { buildGuitar, fretX, pressX, SCALE, stringY, STRING_Z, type StringMesh } from '../src/three/guitar-model'

/**
 * One camera position. The region of the guitar (`x0` to `x1`, `height`) is fitted inside the part of the screen
 * described by `at` (centre, -1 to 1) and `size` (fraction of the screen it may take).
 */
export type View = {
  x0: number; x1: number; y: number; height: number
  pitch: number; yaw: number; roll: number
  at: [number, number]; size: [number, number]
}
export type Layer = 'strings' | 'fretboard' | 'neck' | 'hardware' | 'body'

/** How far each layer travels when the guitar comes apart, front to back. */
const TRAVEL: Record<Layer, number> = { strings: 3.1, hardware: 1.75, fretboard: 0.6, neck: -0.75, body: -2.1 }
/** Where a caption points at, in guitar space. */
const ANCHOR: Record<Layer, [number, number]> = { strings: [1.6, 0.3], hardware: [4.98, 0.6], fretboard: [1.3, -0.36], neck: [2.6, -0.4], body: [6.9, -1.7] }

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mixView = (a: View, b: View, t: number): View => ({
  x0: mix(a.x0, b.x0, t), x1: mix(a.x1, b.x1, t), y: mix(a.y, b.y, t), height: mix(a.height, b.height, t),
  pitch: mix(a.pitch, b.pitch, t), yaw: mix(a.yaw, b.yaw, t), roll: mix(a.roll, b.roll, t),
  at: [mix(a.at[0], b.at[0], t), mix(a.at[1], b.at[1], t)],
  size: [mix(a.size[0], b.size[0], t), mix(a.size[1], b.size[1], t)],
})

/** The model merges its still parts by material, so the material tells which layer a mesh belongs to. */
function layerOf(mesh: THREE.Mesh, spec: Guitar): Layer {
  if (mesh.position.lengthSq() > 0) return 'strings'
  const m = mesh.material as THREE.MeshPhysicalMaterial
  if (m.map) return new THREE.Box3().setFromObject(mesh).min.z < -0.2 ? 'neck' : 'fretboard'
  const color = `#${m.color.getHexString()}`
  if (color === spec.color || (color === spec.edge && m.clearcoat === 0.6)) return 'body'
  return m.iridescence > 0 ? 'fretboard' : 'hardware'
}

function numberTexture(text: string, background: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = background
  g.beginPath()
  g.arc(64, 64, 62, 0, 7)
  g.fill()
  g.fillStyle = '#14161f'
  g.font = '800 92px "Sofia Sans Variable", system-ui, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 64, 70)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** The guitar behind the whole page. It only draws while something is moving. */
export class Stage {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(26, 1, 0.1, 120)
  private root = new THREE.Group()
  private dots = new THREE.Group()
  private layers = new Map<Layer, THREE.Mesh[]>()
  private rest = new Map<THREE.Mesh, number>()
  private model: THREE.Group | null = null
  private strings: StringMesh[] = []
  private marks: Marks = { notes: [] }
  private goal: View
  private eye: View
  private goalApart = 0
  private apart = 0
  private tilt = { x: 0, y: 0 }
  private lean = { x: 0, y: 0 }
  private last = 0
  private raf = 0
  private slow = 0
  private ratio = Math.min(devicePixelRatio, 2)
  private lastString = -1
  /** Someone ran the pointer across a string. */
  onPluck: (string: number, fret: number) => void = () => {}
  onFrame: () => void = () => {}

  constructor(canvas: HTMLCanvasElement, view: View, private reduced: boolean) {
    this.goal = this.eye = view
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.autoUpdate = false
    const pm = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environmentIntensity = 0.45
    pm.dispose()
    const key = new THREE.DirectionalLight('#fff1dc', 2.2)
    key.position.set(3, 11, 8)
    key.target.position.set(4, 0, 0)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 5, bottom: -5, near: 1, far: 28 })
    key.shadow.bias = -0.0008
    key.shadow.normalBias = 0.01
    const rim = new THREE.DirectionalLight('#8f6bff', 3)
    rim.position.set(10, -7, 3)
    const warm = new THREE.DirectionalLight('#ff7a3c', 1.6)
    warm.position.set(-7, 4, 2)
    this.scene.add(key, key.target, rim, warm, this.root)
    this.root.add(this.dots)
    this.resize()
  }

  setGuitar(spec: Guitar) {
    if (this.model) {
      this.root.remove(this.model)
      disposeTree(this.model)
    }
    this.layers.clear()
    this.rest.clear()
    const { group, strings } = buildGuitar(spec)
    this.model = group
    this.strings = strings
    this.root.add(group)
    for (const mesh of group.children as THREE.Mesh[]) {
      const layer = layerOf(mesh, spec)
      this.layers.set(layer, [...(this.layers.get(layer) ?? []), mesh])
      this.rest.set(mesh, mesh.position.z)
    }
    this.place()
    this.wake()
  }

  /** Where the page is: between view `a` and view `b`. */
  setView(a: View, b: View, t: number, apart: number) {
    this.goal = mixView(a, b, t)
    this.goalApart = apart
    this.wake()
  }

  /** `label` goes on the dots in place of the number of the finger. */
  setMarks(marks: Marks, label?: string) {
    this.marks = marks
    disposeTree(this.dots)
    this.dots.clear()
    for (const n of marks.notes) {
      if (!n.fret) continue
      const r = Math.min(0.078, (fretX(n.fret) - fretX(n.fret - 1)) * 0.46)
      const color = FINGER_COLORS[n.finger] ?? FINGER_COLORS[0]
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, 0.08, 32), new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 1, emissive: color, emissiveIntensity: 0.35 }))
      body.rotation.x = Math.PI / 2
      const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 32), new THREE.MeshBasicMaterial({ map: numberTexture(label ?? String(n.finger), color), toneMapped: false }))
      cap.position.z = 0.041
      const dot = new THREE.Group()
      dot.add(body, cap)
      dot.position.set(pressX(n.fret), stringY(n.string, pressX(n.fret)), STRING_Z + 0.045)
      this.dots.add(dot)
    }
    this.renderer.shadowMap.needsUpdate = true
    this.wake()
  }

  pluck(string: number, fret: number, force = 1) {
    const u = this.strings[string]?.uniforms
    if (!u) return
    u.uFrom.value = fret > 0 ? fretX(fret) / SCALE : 0
    u.uAmp.value = this.reduced ? 0 : 0.04 * force
    u.uGlow.value = 1
    this.wake()
  }
  strum(notes: { string: number; fret: number }[]) {
    notes.forEach((n, i) => setTimeout(() => this.pluck(n.string, n.fret), i * 14))
  }

  /** Fret held on a string by the current chord; -1 when the string should not ring. */
  held(string: number) {
    if (this.marks.muted?.includes(string)) return -1
    return Math.max(0, ...this.marks.notes.filter((n) => n.string === string).map((n) => n.fret))
  }

  /** Screen position, in CSS pixels, of the caption of a layer. */
  anchor(layer: Layer): [number, number] {
    const [x, y] = ANCHOR[layer]
    const p = new THREE.Vector3(x, y, TRAVEL[layer] * this.apart + (layer === 'body' ? -0.3 : 0)).project(this.camera)
    return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight]
  }

  /** The pointer moved: the guitar leans a little, and rings if a string was crossed. */
  pointer(x: number, y: number, touch: boolean, play: boolean) {
    const nx = (x / innerWidth) * 2 - 1
    const ny = 1 - (y / innerHeight) * 2
    if (!touch && !this.reduced) this.tilt = { x: nx, y: ny }
    this.wake()
    if (!play || this.apart > 0.05) return void (this.lastString = -1)
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera)
    const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -STRING_Z), new THREE.Vector3())
    const f = hit && hit.x > -0.3 && hit.x < SCALE ? (hit.y / (stringY(5, hit.x) * 2) + 0.5) * 5 : -9
    if (!hit || f < -0.5 || f > 5.5) return void (this.lastString = -1)
    const now = Math.round(f)
    const before = this.lastString
    this.lastString = now
    if (before === now || (before < 0 && !touch)) return
    const step = now > before ? 1 : -1
    for (let s = before < 0 ? now : before + step; ; s += step) {
      const fret = this.held(s)
      if (fret >= 0) this.onPluck(s, fret)
      if (s === now) break
    }
  }

  resize() {
    this.renderer.setSize(innerWidth, innerHeight, false)
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
    this.eye = this.goal
    this.wake()
  }

  private place() {
    for (const [layer, meshes] of this.layers) for (const m of meshes) m.position.z = this.rest.get(m)! + TRAVEL[layer] * this.apart
    this.dots.visible = this.apart < 0.02
    this.renderer.shadowMap.needsUpdate = true
  }

  private wake() {
    if (this.raf || document.hidden) return
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  /** A device that cannot keep up gets a softer picture instead of stutter. */
  private adapt(dt: number) {
    this.slow = dt > 0.028 ? this.slow + 1 : Math.max(0, this.slow - 0.5)
    if (this.slow < 24 || this.ratio <= 0.75) return
    this.slow = 0
    this.ratio = Math.max(0.75, this.ratio * 0.75)
    this.renderer.setPixelRatio(this.ratio)
  }

  private frame = (now: number) => {
    this.raf = 0
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000))
    this.last = now
    this.adapt(dt)
    const k = this.reduced ? 1 : 1 - Math.exp(-dt * 7)
    const before = this.eye
    this.eye = mixView(this.eye, this.goal, k)
    let busy = Math.abs(before.x0 - this.eye.x0) + Math.abs(before.height - this.eye.height) + Math.abs(before.yaw - this.eye.yaw) + Math.abs(before.at[1] - this.eye.at[1]) + Math.abs(before.at[0] - this.eye.at[0]) > 0.0004
    const apart = mix(this.apart, this.goalApart, k)
    if (Math.abs(apart - this.apart) > 0.0002) busy = true
    if (apart !== this.apart) {
      this.apart = Math.abs(apart) < 0.001 && !this.goalApart ? 0 : apart
      this.place()
    }
    for (const a of ['x', 'y'] as const) {
      const d = this.tilt[a] - this.lean[a]
      this.lean[a] += d * k * 0.5
      if (Math.abs(d) > 0.002) busy = true
    }
    this.aim()
    for (const { uniforms: u } of this.strings) {
      if (u.uAmp.value < 0.0004 && u.uGlow.value < 0.01) {
        u.uAmp.value = u.uGlow.value = 0
        continue
      }
      u.uTime.value += dt
      u.uAmp.value *= Math.exp(-dt * 2.4)
      u.uGlow.value *= Math.exp(-dt * 4)
      busy = true
    }
    this.renderer.render(this.scene, this.camera)
    this.onFrame()
    if (busy && !document.hidden) this.raf = requestAnimationFrame(this.frame)
  }

  private aim() {
    const v = this.eye
    const c = this.camera
    const tan = Math.tan(((c.fov / 2) * Math.PI) / 180)
    const width = v.x1 - v.x0
    // The region turns with the camera, so what has to fit is its rolled bounding box.
    const [sin, cos] = [Math.abs(Math.sin(v.roll)), Math.abs(Math.cos(v.roll))]
    const [w, h] = [width * cos + v.height * sin, width * sin + v.height * cos]
    const dist = Math.max(h / 2 / tan / v.size[1], w / 2 / (tan * c.aspect) / v.size[0])
    const pitch = v.pitch + this.lean.y * 0.05
    const yaw = v.yaw + this.lean.x * 0.07
    const x = (v.x0 + v.x1) / 2
    c.position.set(x + Math.sin(yaw) * Math.cos(pitch) * dist, v.y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist)
    c.updateProjectionMatrix()
    // Shifts the picture, not the camera: the guitar keeps its perspective wherever the text needs it to be.
    c.projectionMatrix.elements[8] = -v.at[0]
    c.projectionMatrix.elements[9] = -v.at[1]
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    c.up.set(Math.sin(v.roll), Math.cos(v.roll), 0)
    c.lookAt(x, v.y, 0)
    c.updateMatrixWorld()
  }
}

