import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { IconName } from '../types/icon'
import { Kit } from './icon-kit'
import { ICONS } from './icons'

type Built = { root: THREE.Object3D; animate: (t: number) => void; dur: number; zoom: number }
export type Handle = { play: () => void; setLoop: (on: boolean) => void; dispose: () => void }
type Job = { ctx: CanvasRenderingContext2D; size: number; name: IconName; start: number; loop: boolean; seen: boolean; dirty: boolean }

/**
 * A single WebGL context draws all the icons and copies each one to the canvas on the page. An icon at rest costs
 * nothing: it is only redrawn while it moves.
 */
class IconRenderer {
  private gl: THREE.WebGLRenderer | null = null
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(24, 1, 0.1, 30)
  private built = new Map<IconName, Built>()
  private jobs = new Set<Job>()
  private raf = 0
  private size = 0
  /** A browser without WebGL: the icons disappear, but the rest of the app goes on. */
  private dead = false

  private init() {
    const gl = (this.gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }))
    gl.setPixelRatio(1)
    gl.toneMapping = THREE.NeutralToneMapping
    gl.toneMappingExposure = 0.92
    gl.shadowMap.enabled = true
    const pm = new THREE.PMREMGenerator(gl)
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture
    this.scene.environmentIntensity = 0.5
    pm.dispose()
    const key = new THREE.DirectionalLight('#fff4e2', 2.5)
    key.position.set(-2.4, 4.6, 4.2)
    key.castShadow = true
    key.shadow.mapSize.set(512, 512)
    Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 12 })
    key.shadow.bias = -0.002
    key.shadow.normalBias = 0.02
    key.shadow.radius = 4
    const rim = new THREE.DirectionalLight('#b9a2ff', 1.9)
    rim.position.set(4, 1, -2)
    const fill = new THREE.DirectionalLight('#ffd9b0', 0.5)
    fill.position.set(3, -1, 4)
    this.scene.add(key, rim, fill)
    this.camera.position.set(2.0, 2.15, 6.1)
    this.camera.lookAt(0, 0, 0)
  }

  private get(name: IconName): Built {
    let b = this.built.get(name)
    if (!b) {
      const def = ICONS[name]
      const kit = new Kit()
      const animate = def.build(kit)
      const holder = new THREE.Group()
      holder.add(kit.root)
      holder.scale.setScalar(def.zoom ?? 1)
      b = { root: holder, animate, dur: def.dur ?? 1.4, zoom: def.zoom ?? 1 }
      this.built.set(name, b)
    }
    return b
  }

  mount(canvas: HTMLCanvasElement, name: IconName, css: number): Handle {
    const size = Math.round(css * Math.min(devicePixelRatio, 2))
    canvas.width = canvas.height = size
    const job: Job = { ctx: canvas.getContext('2d')!, size, name, start: -1, loop: false, seen: false, dirty: true }
    this.jobs.add(job)
    const io = new IntersectionObserver(([e]) => {
      job.seen = e.isIntersecting
      this.wake()
    }, { rootMargin: '120px' })
    io.observe(canvas)
    return {
      play: () => {
        if (job.start < 0) job.start = performance.now()
        this.wake()
      },
      setLoop: (on) => {
        job.loop = on
        if (on && job.start < 0) job.start = performance.now()
        this.wake()
      },
      dispose: () => {
        io.disconnect()
        this.jobs.delete(job)
      },
    }
  }

  private wake() {
    if (!this.raf && !this.dead) this.raf = requestAnimationFrame(this.frame)
  }

  private frame = (now: number) => {
    this.raf = 0
    let more = false
    if (!this.gl) {
      try {
        this.init()
      } catch {
        this.dead = true
        return
      }
    }
    for (const job of this.jobs) {
      if (!job.seen || (!job.dirty && job.start < 0)) continue
      const b = this.get(job.name)
      let t = 0
      if (job.start >= 0) {
        t = Math.max(0, (now - job.start) / 1000 / b.dur)
        if (t >= 1) {
          t = 0
          // On repeat, rests between one round and the next.
          job.start = job.loop ? now + 1300 : -1
        }
        if (job.start >= 0) more = true
      }
      this.draw(job, b, t)
      job.dirty = false
    }
    if (more) this.raf = requestAnimationFrame(this.frame)
  }

  private draw(job: Job, b: Built, t: number) {
    const gl = this.gl!
    if (this.size !== job.size) {
      gl.setSize(job.size, job.size, false)
      this.size = job.size
    }
    b.animate(t)
    this.scene.add(b.root)
    gl.render(this.scene, this.camera)
    this.scene.remove(b.root)
    job.ctx.clearRect(0, 0, job.size, job.size)
    job.ctx.drawImage(gl.domElement, 0, 0)
  }
}

export const icons = new IconRenderer()
