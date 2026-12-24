import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Guitar } from '../data/rewards'
import type { Spot } from '../data/types'
import { FINGER_COLORS, type Marker, type Marks } from './fingers'
import { disposeTree } from './geometry'
import { buildGuitar, FRETS, fretX, pressX, SCALE, stringY, STRING_Z, type StringMesh } from './guitar-model'

type Region = { x0: number; x1: number; y: number; h: number; pitch: number; yaw: number; roll?: number; anchor?: boolean }
type Pop = { obj: THREE.Object3D; born: number; dying: number; key: string }

const SPOTS: Record<Exclude<Spot, 'hand'>, Region> = {
  cover: { x0: -2.1, x1: 9.7, y: 0, h: 8, pitch: -0.34, yaw: -0.16, roll: -0.42 },
  whole: { x0: -2.7, x1: 10, y: 0, h: 5.9, pitch: -0.28, yaw: -0.12 },
  body: { x0: 3.4, x1: 10, y: 0, h: 5.6, pitch: -0.4, yaw: -0.3 },
  neck: { x0: -0.35, x1: 5, y: 0, h: 1.3, pitch: -0.42, yaw: 0 },
  head: { x0: -2.8, x1: 0.7, y: -0.1, h: 1.7, pitch: -0.45, yaw: 0.28 },
  pickups: { x0: 4.3, x1: 7.2, y: 0, h: 2, pitch: -0.55, yaw: -0.25 },
  bridge: { x0: 5.4, x1: 7.6, y: 0, h: 1.8, pitch: -0.6, yaw: 0.3 },
  knobs: { x0: 6.8, x1: 9.4, y: 1.2, h: 2.2, pitch: -0.5, yaw: -0.3 },
  eyes: { x0: -0.9, x1: 5.2, y: 0, h: 2.6, pitch: -1.02, yaw: 0.22 },
}

function label(text: string, o: { bg?: string; fg: string; size?: number; ring?: string }) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  if (o.bg) {
    g.fillStyle = o.bg
    g.beginPath()
    g.arc(64, 64, 62, 0, 7)
    g.fill()
  }
  if (o.ring) {
    g.strokeStyle = o.ring
    g.lineWidth = 12
    g.beginPath()
    g.arc(64, 64, 50, 0, 7)
    g.stroke()
  }
  g.fillStyle = o.fg
  g.font = `800 ${o.size ?? 86}px "Sofia Sans Variable", system-ui, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 64, 70)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

const spring = (t: number) => (t >= 0.45 ? 1 : 1 - Math.exp(-t * 11) * Math.cos(t * 17))

export class GuitarScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(26, 1, 0.1, 80)
  private root = new THREE.Group()
  private marksGroup = new THREE.Group()
  private guides = new THREE.Group()
  /** Number of each string at the nut; only shows up when a string is asked for. */
  private names = new THREE.Group()
  private wanted: number | null = null
  private strip: THREE.MeshBasicMaterial | null = null
  private error: { string: number; group: THREE.Group; light: THREE.MeshBasicMaterial; bornAt: number } | null = null
  private model: THREE.Group | null = null
  private strings: StringMesh[] = []
  private pops: Pop[] = []
  private region: Region = SPOTS.whole
  private eye = { x: 4, y: 0, dist: 20, pitch: -0.3, yaw: 0, roll: 0, shift: 0 }
  private goal = { ...this.eye }
  private drag = { yaw: 0, pitch: 0 }
  private raf = 0
  private last = 0
  private visible = true
  private snap = true
  private aimed = false
  private flip = 1
  private settled = true
  private ratio = Math.min(devicePixelRatio, 2)
  private slow = 0
  private marks: Marks = { notes: [] }
  private gesture: { mode: 'rotate' | 'play'; x: number; y: number; id: number; sy: number } | null = null
  private cleanups: (() => void)[] = []
  /** Called when the person plays a string in the 3D view. */
  onPluck: (string: number, fret: number, tap: boolean) => void = () => {}

  /** `ordinal` writes the number of a string in the language of the person: 6th, 6ª. */
  constructor(private canvas: HTMLCanvasElement, private reduced: boolean, private ordinal: (n: number) => string) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.toneMappingExposure = 0.95
    this.renderer.shadowMap.enabled = true
    // The shadow only changes when a finger comes in or leaves, or when the guitar is swapped.
    this.renderer.shadowMap.autoUpdate = false
    const pm = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environmentIntensity = 0.42
    pm.dispose()

    const key = new THREE.DirectionalLight('#fff1dc', 2.1)
    key.position.set(1, 5, 9)
    key.target.position.set(4, 0, 0)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 5, bottom: -5, near: 1, far: 20 })
    key.shadow.bias = -0.0008
    key.shadow.normalBias = 0.01
    const rim = new THREE.DirectionalLight('#8f6bff', 2.6)
    rim.position.set(10, -7, 3)
    const warm = new THREE.DirectionalLight('#ff7a3c', 1.4)
    warm.position.set(-7, 4, 2)
    this.scene.add(key, key.target, rim, warm, this.root)
    this.root.add(this.marksGroup, this.guides, this.names)

    const ro = new ResizeObserver(() => this.resize())
    ro.observe(canvas.parentElement!)
    const io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting
      if (this.visible) this.wake()
    })
    io.observe(canvas)
    this.cleanups.push(() => ro.disconnect(), () => io.disconnect())
    this.listen()
    this.buildGuides()
    // Redraws the labels when the font arrives.
    void document.fonts?.load('800 20px "Sofia Sans Variable"').then(() => {
      this.buildGuides()
      const m = this.marks
      this.setMarks({ notes: [] })
      this.setMarks(m)
    })
  }

  setGuitar(spec: Guitar) {
    if (this.model) {
      this.root.remove(this.model)
      disposeTree(this.model)
    }
    const { group, strings } = buildGuitar(spec)
    this.model = group
    this.strings = strings
    this.root.add(group)
    this.renderer.shadowMap.needsUpdate = true
    this.wake()
  }

  setLeftHanded(left: boolean) {
    const flip = left ? -1 : 1
    if (flip === this.flip) return
    this.flip = flip
    this.root.scale.x = flip
    this.snap = true
    this.aim(this.region)
    this.buildGuides()
    const m = this.marks
    this.setMarks({ notes: [] })
    this.setMarks(m)
    this.askString(this.wanted)
  }

  /** A strip of light under the string: a glowing wire alone disappears from afar. */
  private light(string: number, color: string) {
    const h = 0.052
    const [a, b] = [stringY(string, 0), stringY(string, SCALE)]
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, a - h, 0, SCALE, b - h, 0, SCALE, b + h, 0, 0, a + h, 0], 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }))
    m.position.z = 0.012
    m.renderOrder = 1
    return m
  }

  /** Blinks in red the string played by mistake, with an X on the fret that sounded. With no fret, just the string. */
  markMiss(string: number, fret: number | null) {
    this.noMiss()
    const group = new THREE.Group()
    const strip = this.light(string, '#ff3b30')
    strip.position.z = 0.014
    group.add(strip)
    if (fret !== null) {
      const r = fret ? Math.min(0.092, (fretX(fret) - fretX(fret - 1)) * 0.5) : 0.078
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(r, 36),
        new THREE.MeshBasicMaterial({ map: label('×', { bg: '#ff3b30', fg: '#ffffff', size: 122 }), toneMapped: false, depthTest: false, transparent: true }),
      )
      m.position.set(fret ? pressX(fret) : -0.2, stringY(string, Math.max(0, pressX(fret))), STRING_Z + 0.1)
      m.scale.x = this.flip
      m.renderOrder = 8
      group.add(m)
    }
    this.root.add(group)
    this.error = { string, group, light: strip.material, bornAt: performance.now() }
    this.wake()
  }
  private noMiss() {
    if (!this.error) return
    const u = this.strings[this.error.string]?.uniforms
    if (u) u.uMiss.value = 0
    this.root.remove(this.error.group)
    disposeTree(this.error.group)
    this.error = null
  }

  /** Lights up the string the person should play and numbers them all. null turns it off. */
  askString(string: number | null) {
    this.wanted = string
    disposeTree(this.names)
    this.names.clear()
    if (string !== null) for (let i = 0; i < 6; i++) {
      const turn = i === string
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(turn ? 0.072 : 0.05, 32),
        new THREE.MeshBasicMaterial({ map: label(this.ordinal(6 - i), turn ? { bg: '#ffc629', fg: '#14161f', size: 66 } : { bg: '#14161f', fg: '#b4bbd0', size: 60 }), toneMapped: false, depthTest: false, transparent: true }),
      )
      m.position.set(turn ? -0.2 : -0.17, stringY(i, 0), 0.13)
      m.scale.x = this.flip
      m.renderOrder = turn ? 6 : 5
      this.names.add(m)
    }
    this.strip = null
    if (string !== null) {
      const m = this.light(string, '#ffc629')
      this.strip = m.material
      this.names.add(m)
    }
    this.wake()
  }

  /** Fret numbers under the neck. */
  private buildGuides() {
    disposeTree(this.guides)
    this.guides.clear()
    const plane = (text: string, x: number, y: number, size: number, fg: string) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: label(text, { fg }), transparent: true, depthTest: false, toneMapped: false }))
      m.position.set(x, y, 0.09)
      m.scale.x = this.flip
      m.renderOrder = 4
      this.guides.add(m)
    }
    for (let n = 1; n <= FRETS; n++) {
      const x = (fretX(n) + fretX(n - 1)) / 2
      plane(String(n), x, stringY(0, x) - 0.2, Math.min(0.17, (fretX(n) - fretX(n - 1)) * 0.95), [3, 5, 7, 9, 12, 15, 17, 19, 21].includes(n) ? '#ffffff' : '#a9b0c4')
    }
    this.wake()
  }

  setGuides(on: boolean) {
    this.guides.visible = on
    this.wake()
  }

  setMarks(next: Marks) {
    this.marks = next
    const now = performance.now() / 1000
    const want = new Map<string, () => THREE.Object3D>()
    if (next.barre) {
      const b = next.barre
      want.set(`b${b.fret}-${b.from}-${b.to}-${b.finger}`, () => this.barre(b))
    }
    for (const n of next.notes) {
      const inBarre = next.barre && n.fret === next.barre.fret && n.finger === next.barre.finger && n.string > next.barre.from
      if (!inBarre) want.set(`n${n.string}-${n.fret}-${n.finger}`, () => this.dot(n))
    }
    for (const n of next.next ?? []) {
      if (!next.notes.some((m) => m.string === n.string && m.fret === n.fret)) want.set(`g${n.string}-${n.fret}-${n.finger}`, () => this.ghost(n))
    }
    for (const s of next.muted ?? []) want.set(`x${s}`, () => this.flag(s, false))
    for (const p of this.pops) {
      if (want.has(p.key) && !p.dying) want.delete(p.key)
      else if (!p.dying) p.dying = now
    }
    let i = 0
    for (const [key, make] of want) {
      const obj = make()
      obj.scale.setScalar(0.001)
      this.marksGroup.add(obj)
      this.pops.push({ obj, key, born: now + (this.reduced ? -1 : i++ * 0.05), dying: 0 })
    }
    this.wake()
  }

  private dot(n: Marker) {
    if (n.fret === 0) return this.flag(n.string, true)
    const g = new THREE.Group()
    const r = Math.min(0.074, (fretX(n.fret) - fretX(n.fret - 1)) * 0.46)
    const color = FINGER_COLORS[n.finger] ?? FINGER_COLORS[0]
    const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 1, emissive: color, emissiveIntensity: 0.3 })
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, 0.075, 32), mat)
    body.rotation.x = Math.PI / 2
    body.castShadow = true
    const cap = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.92, 32),
      new THREE.MeshBasicMaterial({ map: label(n.finger ? String(n.finger) : '', { bg: color, fg: '#14161f', size: 92 }), toneMapped: false }),
    )
    cap.position.z = 0.039
    cap.scale.x = this.flip
    g.add(body, cap)
    const x = pressX(n.fret)
    g.position.set(x, stringY(n.string, x), STRING_Z + 0.045)
    return g
  }

  /** Outline of the next note, so the hand can get ready. */
  private ghost(n: Marker) {
    const x = pressX(n.fret)
    const r = n.fret === 0 ? 0.05 : Math.min(0.066, (fretX(n.fret) - fretX(n.fret - 1)) * 0.42)
    const m = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.72, r, 32),
      new THREE.MeshBasicMaterial({ color: FINGER_COLORS[n.finger] ?? FINGER_COLORS[0], transparent: true, opacity: 0.8, toneMapped: false, depthTest: false }),
    )
    m.renderOrder = 2
    const g = new THREE.Group()
    g.add(m)
    g.position.set(n.fret === 0 ? -0.17 : x, stringY(n.string, x), STRING_Z + 0.03)
    return g
  }

  private flag(string: number, open: boolean) {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(0.056, 24),
      new THREE.MeshBasicMaterial({ map: open ? label('', { bg: '#14161f', fg: '#fff', ring: '#efe7d2' }) : label('×', { bg: '#14161f', fg: '#ff7b70', size: 120 }), toneMapped: false, depthTest: false, transparent: true }),
    )
    m.renderOrder = 3
    m.scale.x = this.flip
    const g = new THREE.Group()
    g.add(m)
    g.position.set(-0.17, stringY(string, 0), 0.12)
    return g
  }

  private barre(b: NonNullable<Marks['barre']>) {
    const x = pressX(b.fret)
    const y0 = stringY(b.from, x)
    const y1 = stringY(b.to, x)
    const color = FINGER_COLORS[b.finger]
    const m = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.058, y1 - y0, 8, 20),
      new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.8, emissive: color, emissiveIntensity: 0.25, transparent: true, opacity: 0.88 }),
    )
    m.scale.z = 0.55
    const g = new THREE.Group()
    g.add(m)
    g.position.set(x, (y0 + y1) / 2, STRING_Z + 0.025)
    return g
  }

  /** Frames a part of the guitar, or the frets in use. */
  focus(spot: Spot, frets?: [number, number]) {
    if (spot !== 'hand') return this.aim(SPOTS[spot])
    let [a, b] = frets ?? [1, 4]
    a = Math.max(1, a - (a > 1 ? 1 : 0))
    b = Math.min(FRETS, Math.max(b + 1, a + 3))
    const x0 = a <= 2 ? -0.32 : fretX(a - 1) - 0.08
    this.aim({ x0, x1: fretX(b) + 0.06, y: -0.06, h: 1.12, pitch: -0.34, yaw: 0, anchor: true })
  }

  private aim(r: Region) {
    // The first framing is instant; only the next ones travel.
    if (!this.aimed) this.snap = this.aimed = true
    this.region = r
    this.drag.yaw = this.drag.pitch = 0
    this.fit()
  }

  private fit() {
    const r = this.region
    const v = Math.tan(((this.camera.fov / 2) * Math.PI) / 180)
    const w = r.x1 - r.x0
    const dist = Math.max(r.h / 2 / v, w / 2 / (v * this.camera.aspect)) * 1.03 + 0.15
    // On wide screens the extra room goes to the next frets, not to the headstock.
    const spare = Math.max(0, dist * v * this.camera.aspect * 2 - w)
    // Shifts the image, not the camera: that way the fingers are still seen straight on.
    const slide = r.anchor ? spare / 2 - Math.min(spare / 2, 0.42) : 0
    this.goal = {
      shift: (slide / (dist * v * this.camera.aspect)) * this.flip,
      x: ((r.x0 + r.x1) / 2) * this.flip, y: r.y, dist,
      pitch: r.pitch, yaw: r.yaw * this.flip, roll: (r.roll ?? 0) * this.flip,
    }
    if (this.snap || this.reduced) {
      this.eye = { ...this.goal }
      this.snap = false
    }
    this.wake()
  }

  pluck(string: number, fret: number, force = 1) {
    const u = this.strings[string]?.uniforms
    if (!u) return
    u.uFrom.value = fret > 0 ? fretX(fret) / SCALE : 0
    u.uAmp.value = this.reduced ? 0 : 0.034 * force
    u.uGlow.value = 0.9
    this.wake()
  }

  private resize() {
    const el = this.canvas.parentElement!
    const [w, h] = [el.clientWidth, el.clientHeight]
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.snap = true
    this.fit()
  }

  private wake() {
    if (!this.raf && this.visible) {
      this.last = performance.now()
      this.raf = requestAnimationFrame(this.frame)
    }
  }

  /** A device that cannot keep up gets a less dense image instead of stuttering. */
  private adapt(dt: number) {
    this.slow = dt > 0.028 ? this.slow + 1 : Math.max(0, this.slow - 0.5)
    if (this.slow < 24 || this.ratio <= 0.75) return
    this.slow = 0
    this.ratio = Math.max(0.75, this.ratio * 0.75)
    this.renderer.setPixelRatio(this.ratio)
    const el = this.canvas.parentElement!
    this.renderer.setSize(el.clientWidth, el.clientHeight, false)
  }

  private frame = (t: number) => {
    this.raf = 0
    const dt = Math.min(0.05, Math.max(0.001, (t - this.last) / 1000))
    this.last = t
    let busy = false
    this.adapt(dt)

    const k = 1 - Math.exp(-dt * 5.5)
    for (const p of ['x', 'y', 'dist', 'pitch', 'yaw', 'roll', 'shift'] as const) {
      const d = this.goal[p] - this.eye[p]
      this.eye[p] += d * k
      if (Math.abs(d) > 0.0008) busy = true
    }
    const { x, y, dist } = this.eye
    const pitch = this.eye.pitch + this.drag.pitch
    const yaw = this.eye.yaw + this.drag.yaw
    this.camera.position.set(x + Math.sin(yaw) * Math.cos(pitch) * dist, y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist)
    this.camera.updateProjectionMatrix()
    this.camera.projectionMatrix.elements[8] = this.eye.shift
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert()
    this.camera.up.set(Math.sin(this.eye.roll), Math.cos(this.eye.roll), 0)
    this.camera.lookAt(x, y, 0)

    if (this.error) {
      // Three blinks and it is gone: long enough to see without holding the screen on the next note.
      const age = (t - this.error.bornAt) / 1000
      const strength = age > 1.5 ? 0 : (this.reduced ? 1 : 0.62 + 0.38 * Math.cos(age * 12.6)) * Math.min(1, (1.5 - age) * 4)
      const u = this.strings[this.error.string]?.uniforms
      if (u) u.uMiss.value = strength
      this.error.light.opacity = strength * 0.75
      const x = this.error.group.children[1]
      if (x) x.scale.set(this.flip * (this.reduced ? 1 : Math.max(0.001, spring(Math.max(0, age)))) * Math.min(1, Math.max(0.001, (1.5 - age) * 6)), Math.min(1, Math.max(0.001, (1.5 - age) * 6)), 1)
      if (age > 1.5) this.noMiss()
      busy = true
    }
    this.strings.forEach((s, i) => {
      const u = s.uniforms
      // Pulses slowly while it waits: draws the eye without tiring it.
      if (i === this.wanted) {
        const light = this.reduced ? 0.8 : 0.7 + 0.3 * Math.sin(t / 260)
        u.uGlow.value = Math.max(u.uGlow.value * Math.exp(-dt * 5), light)
        if (this.strip) this.strip.opacity = light * 0.6
        u.uTime.value += dt
        u.uAmp.value *= Math.exp(-dt * 2.6)
        if (!this.reduced || u.uAmp.value > 0.0004) busy = true
        return
      }
      if (u.uAmp.value < 0.0004 && u.uGlow.value < 0.01) {
        u.uAmp.value = u.uGlow.value = 0
        return
      }
      u.uTime.value += dt
      u.uAmp.value *= Math.exp(-dt * 2.6)
      u.uGlow.value *= Math.exp(-dt * 5)
      busy = true
    })

    const now = t / 1000
    const moving = this.pops.some((p) => p.dying || now - p.born < 0.6)
    if (moving || this.settled !== moving) this.renderer.shadowMap.needsUpdate = true
    this.settled = moving
    this.pops = this.pops.filter((p) => {
      if (p.dying) {
        const s = 1 - (now - p.dying) / 0.12
        if (s <= 0 || this.reduced) {
          this.marksGroup.remove(p.obj)
          disposeTree(p.obj)
          return false
        }
        p.obj.scale.setScalar(s)
        busy = true
        return true
      }
      const age = now - p.born
      p.obj.scale.setScalar(Math.max(0.001, age < 0 ? 0.001 : spring(age)))
      if (age < 0.5) busy = true
      return true
    })

    this.renderer.render(this.scene, this.camera)
    if (busy && this.visible) this.raf = requestAnimationFrame(this.frame)
  }

  // Touch: on the strings it plays, away from them it rotates.
  private at(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect()
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera)
    const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -STRING_Z), new THREE.Vector3())
    return hit && { x: hit.x * this.flip, y: hit.y }
  }

  private listen() {
    const c = this.canvas
    const idx = (p: { x: number; y: number }) => ((p.y / (stringY(5, p.x) * 2)) + 0.5) * 5
    const heldFret = (s: number) => {
      if (this.marks.muted?.includes(s)) return -1
      const own = this.marks.notes.filter((n) => n.string === s)
      return own.length ? Math.max(...own.map((n) => n.fret)) : 0
    }
    const down = (e: PointerEvent) => {
      const p = this.at(e)
      if (!p) return
      const f = idx(p)
      const onStrings = p.x > -0.3 && p.x < SCALE && f > -0.6 && f < 5.6
      this.gesture = { mode: onStrings ? 'play' : 'rotate', x: e.clientX, y: e.clientY, id: e.pointerId, sy: f }
      c.setPointerCapture(e.pointerId)
      if (onStrings) {
        const s = Math.min(5, Math.max(0, Math.round(f)))
        let fret = 0
        if (p.x > 0) while (fret < FRETS && fretX(fret) < p.x) fret++
        this.onPluck(s, p.x > fretX(FRETS) ? Math.max(0, heldFret(s)) : fret, true)
      }
    }
    const move = (e: PointerEvent) => {
      const g = this.gesture
      if (!g || g.id !== e.pointerId) return
      if (g.mode === 'rotate') {
        this.drag.yaw = THREE.MathUtils.clamp(this.drag.yaw - (e.clientX - g.x) * 0.005, -0.9, 0.9)
        if (e.pointerType === 'mouse') this.drag.pitch = THREE.MathUtils.clamp(this.drag.pitch - (e.clientY - g.y) * 0.005, -0.7, 0.9)
        g.x = e.clientX
        g.y = e.clientY
        this.wake()
        return
      }
      const p = this.at(e)
      if (!p) return
      const f = idx(p)
      const [lo, hi] = [Math.min(g.sy, f), Math.max(g.sy, f)]
      const hits = [0, 1, 2, 3, 4, 5].filter((s) => s > lo && s <= hi)
      if (f < g.sy) hits.reverse()
      for (const s of hits) {
        const fret = heldFret(s)
        if (fret >= 0) this.onPluck(s, fret, false)
      }
      g.sy = f
    }
    const up = () => (this.gesture = null)
    const hover = (e: PointerEvent) => {
      if (this.gesture) return
      const p = this.at(e)
      const f = p ? idx(p) : -9
      c.style.cursor = p && p.x > -0.3 && p.x < SCALE && f > -0.6 && f < 5.6 ? 'pointer' : 'grab'
    }
    const reset = () => {
      this.drag.yaw = this.drag.pitch = 0
      this.wake()
    }
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointermove', move)
    c.addEventListener('pointermove', hover)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', up)
    c.addEventListener('dblclick', reset)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.visible = false
    this.cleanups.forEach((f) => f())
    disposeTree(this.scene)
    this.scene.environment?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
