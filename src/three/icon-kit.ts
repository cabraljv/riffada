import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { extrude, roundedPolygon, type P } from './geometry'

export type Finish = 'plastic' | 'metal' | 'fabric' | 'light' | 'glass'
const cache = new Map<string, THREE.Material>()
export function mat(color: string, finish: Finish = 'plastic'): THREE.Material {
  const key = color + finish
  let m = cache.get(key)
  if (!m) {
    if (finish === 'metal') m = new THREE.MeshStandardMaterial({ color, metalness: 0.95, roughness: 0.28 })
    else if (finish === 'fabric') m = new THREE.MeshStandardMaterial({ color, roughness: 0.92 })
    else if (finish === 'light') m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.85, roughness: 0.5 })
    else if (finish === 'glass') m = new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity: 0.32, roughness: 0.08, clearcoat: 1 })
    else m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.25 })
    cache.set(key, m)
  }
  return m
}

/** Palette of the objects: the same embroidery threads as the rest of the app. */
export const C = {
  bone: '#efe7d2', sulfur: '#ffc629', blood: '#e5392f', purple: '#8b5cf6', green: '#2cc5a5', orange: '#ff8a2a', pink: '#ff5b8a',
  black: '#23252e', graphite: '#3d4152', jeans: '#4a5a86', wood: '#b9743a', steel: '#d5d9e2', gold: '#f2b632', rust: '#b4532a',
}

type Opt = { at?: [number, number, number]; rot?: [number, number, number]; scale?: number | [number, number, number]; in?: THREE.Object3D }
export class Kit {
  root = new THREE.Group()
  put(geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], o: Opt = {}) {
    const mesh = new THREE.Mesh(geo, m)
    if (o.at) mesh.position.set(...o.at)
    if (o.rot) mesh.rotation.set(...o.rot)
    if (typeof o.scale === 'number') mesh.scale.setScalar(o.scale)
    else if (o.scale) mesh.scale.set(...o.scale)
    const solid = !(m instanceof THREE.Material && m.transparent)
    mesh.castShadow = solid
    mesh.receiveShadow = true
    ;(o.in ?? this.root).add(mesh)
    return mesh
  }
  group(o: Opt = {}) {
    const g = new THREE.Group()
    if (o.at) g.position.set(...o.at)
    if (o.rot) g.rotation.set(...o.rot)
    ;(o.in ?? this.root).add(g)
    return g
  }
  box(w: number, h: number, d: number, m: THREE.Material, o: Opt = {}, r = 0.06) {
    return this.put(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, o)
  }
  cyl(r: number, h: number, m: THREE.Material, o: Opt = {}, r2 = r, sec = 40) {
    return this.put(new THREE.CylinderGeometry(r2, r, h, sec), m, o)
  }
  ball(r: number, m: THREE.Material, o: Opt = {}) {
    return this.put(new THREE.SphereGeometry(r, 36, 24), m, o)
  }
  pill(r: number, len: number, m: THREE.Material, o: Opt = {}) {
    return this.put(new THREE.CapsuleGeometry(r, len, 8, 20), m, o)
  }
  ring(r: number, tube: number, m: THREE.Material, o: Opt = {}, arc = Math.PI * 2) {
    return this.put(new THREE.TorusGeometry(r, tube, 18, 48, arc), m, o)
  }
  lathe(pts: P[], m: THREE.Material, o: Opt = {}) {
    return this.put(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48), m, o)
  }
  /** A cut-out plate, centered in its thickness. */
  plate(pts: P[], r: number | number[], depth: number, m: THREE.Material | THREE.Material[], o: Opt = {}, bevel = 0.04) {
    return this.shape(roundedPolygon(pts, r), depth, m, o, bevel)
  }
  shape(s: THREE.Shape, depth: number, m: THREE.Material | THREE.Material[], o: Opt = {}, bevel = 0.04) {
    const g = extrude(s, depth, bevel, 4)
    g.translate(0, 0, -depth / 2)
    return this.put(g, m, o)
  }
  tube(pts: [number, number, number][], r: number, m: THREE.Material, o: Opt = {}) {
    return this.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 48, r, 12), m, o)
  }
}

// Animation curves: t goes from 0 to 1 and the object always comes back to rest.
export const wave = (t: number, n = 1) => Math.sin(t * Math.PI * 2 * n)
export const fade = (t: number) => Math.sin(t * Math.PI)
/** A swing that loses strength. */
export const wobble = (t: number, n = 3) => Math.sin(t * Math.PI * 2 * n) * (1 - t) ** 1.6
export const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
export const span = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)))
/** Goes, waits and comes back. */
export const trip = (t: number, a = 0.3, b = 0.7) => ease(span(t, 0, a)) - ease(span(t, b, 1))
export const hop = (t: number) => Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t)
