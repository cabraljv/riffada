import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Guitar } from '../data/rewards'
import { extrude, roundedPolygon, splineShape, type P } from './geometry'

/** Pestana em x=0, ponte em x=SCALE. Corda grave em y negativo, como na tablatura. */
export const SCALE = 6.48
export const FRETS = 22
const NUT_SPAN = 0.64
const BRIDGE_SPAN = 0.84
/** O braço é mais largo que o de verdade para os dedos caberem na tela. */
const MARGIN = 0.075
export const STRING_Z = 0.07

export const fretX = (n: number) => SCALE * (1 - 2 ** (-n / 12))
/** Onde o dedo aperta: logo atrás do traste. */
export const pressX = (n: number) => (n <= 0 ? -0.13 : fretX(n) - Math.min(0.13, (fretX(n) - fretX(n - 1)) * 0.42))
export const stringY = (i: number, x: number) => {
  const t = Math.max(0, x) / SCALE
  return (NUT_SPAN + (BRIDGE_SPAN - NUT_SPAN) * t) * (i / 5 - 0.5)
}
const boardHalf = (x: number) => (NUT_SPAN + (BRIDGE_SPAN - NUT_SPAN) * (x / SCALE)) / 2 + MARGIN

export type StringMesh = { uniforms: { uAmp: { value: number }; uTime: { value: number }; uFrom: { value: number }; uGlow: { value: number }; uErro: { value: number } } }

const BODIES: Record<Guitar['corpo'], { shape: () => THREE.Shape; knobs: P[]; toggle: P; jack: P }> = {
  v: {
    shape: () => roundedPolygon([[4.05, -0.5], [9.2, -2.75], [9.75, -2.05], [7.75, 0], [9.75, 2.05], [9.2, 2.75], [4.05, 0.5]], [0.2, 0.28, 0.35, 0.55, 0.35, 0.28, 0.2]),
    knobs: [[7.55, 0.95], [8.05, 1.35], [8.55, 1.75]], toggle: [7.35, -1.05], jack: [9.05, 2.25],
  },
  raio: {
    shape: () => roundedPolygon([[4.2, -0.5], [4.75, -1.65], [7.5, -1.45], [9.5, -1.75], [8.95, 0.3], [9.95, 2.6], [7.4, 1.45], [4.1, 2.25], [4.75, 0.75], [4.2, 0.5]], [0.12, 0.3, 0.5, 0.35, 0.6, 0.3, 0.6, 0.3, 0.25, 0.12]),
    knobs: [[7.45, 0.85], [7.95, 1.05], [8.45, 1.25]], toggle: [5.1, -1.2], jack: [9.2, 1.9],
  },
  strat: {
    shape: () => splineShape([[4.45, -0.5], [4.15, -0.85], [3.6, -1.35], [3.75, -1.65], [4.7, -1.6], [6.1, -1.4], [7.4, -1.75], [8.7, -1.65], [9.4, -0.8], [9.45, 0.3], [9.1, 1.4], [8.1, 2.0], [7, 1.75], [6, 1.4], [5.1, 1.5], [4.35, 1.75], [4.15, 1.6], [4.65, 1.05], [4.85, 0.65], [4.6, 0.5]]),
    knobs: [[7.5, 0.95], [7.95, 1.2], [8.4, 1.4]], toggle: [7.0, 1.2], jack: [8.95, 1.1],
  },
}

export function woodTexture(base: string, streak: string, w = 1024, h = 128) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = base
  g.fillRect(0, 0, w, h)
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  g.strokeStyle = streak
  for (let i = 0; i < 160; i++) {
    g.globalAlpha = 0.05 + rnd() * 0.16
    g.lineWidth = 0.5 + rnd() * 1.6
    const y = rnd() * h
    const x = rnd() * w
    g.beginPath()
    g.moveTo(x, y)
    g.bezierCurveTo(x + 90, y + rnd() * 6 - 3, x + 180, y + rnd() * 6 - 3, x + 120 + rnd() * 400, y + rnd() * 8 - 4)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

const cyl = (r: number, h: number, seg = 20) => new THREE.CylinderGeometry(r, r, h, seg)

export function buildGuitar(spec: Guitar): { group: THREE.Group; strings: StringMesh[] } {
  const group = new THREE.Group()
  const paint = new THREE.MeshPhysicalMaterial({
    color: spec.cor, roughness: spec.brilho === 'metal' ? 0.32 : 0.28, metalness: spec.brilho === 'metal' ? 0.55 : 0.05,
    clearcoat: 1, clearcoatRoughness: 0.08,
  })
  const trim = new THREE.MeshPhysicalMaterial({ color: spec.borda, roughness: 0.4, clearcoat: 0.6 })
  const chrome = new THREE.MeshStandardMaterial({ color: '#cfd3da', metalness: 1, roughness: 0.22 })
  const nickel = new THREE.MeshStandardMaterial({ color: '#b9b4a6', metalness: 1, roughness: 0.3 })
  const black = new THREE.MeshPhysicalMaterial({ color: '#17181d', roughness: 0.45, clearcoat: 0.4 })
  const bone = new THREE.MeshPhysicalMaterial({ color: '#efe7d2', roughness: 0.5, clearcoat: 0.3 })
  const ebony = new THREE.MeshStandardMaterial({ map: woodTexture('#22150f', '#000000'), roughness: 0.72, envMapIntensity: 0.5 })
  const maple = new THREE.MeshStandardMaterial({ map: woodTexture('#b98a55', '#7a5024'), roughness: 0.5 })
  const pearl = new THREE.MeshPhysicalMaterial({ color: '#f1ead9', roughness: 0.25, metalness: 0.15, iridescence: 0.7, iridescenceIOR: 1.6, clearcoat: 1 })

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, parent: THREE.Object3D = group) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }

  // Corpo: bloco principal e um tampo fino com friso.
  const def = BODIES[spec.corpo]
  const shape = def.shape()
  add(extrude(shape, 0.3, 0.09, 5, 24), paint, 0, 0, -0.62)
  add(extrude(shape, 0.012, 0.035, 2, 24), [paint, trim], 0, 0, -0.235)

  // Braço e escala.
  const end = fretX(FRETS) + 0.07
  const plank = (inset: number, x1: number) =>
    roundedPolygon([[0, -boardHalf(0) + inset], [x1, -boardHalf(x1) + inset], [x1, boardHalf(x1) - inset], [0, boardHalf(0) - inset]], 0.02)
  add(extrude(plank(0.08, end + 0.25), 0.1, 0.08, 5), maple, 0, 0, -0.29)
  const board = add(extrude(plank(0.012, end), 0.07, 0.012, 2), ebony, 0, 0, -0.082)
  const uv = board.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.22, uv.getY(i) * 0.9)
  add(new RoundedBoxGeometry(0.075, NUT_SPAN + MARGIN * 2, 0.13, 3, 0.02), bone, -0.035, 0, -0.02)
  for (let n = 1; n <= FRETS; n++) {
    const f = add(cyl(0.013, boardHalf(fretX(n)) * 2 - 0.02, 10), chrome, fretX(n), 0, 0.002)
    f.scale.z = 1.35
  }

  // Marcações em barbatana de tubarão, clássicas do metal.
  for (const n of [3, 5, 7, 9, 12, 15, 17, 19, 21]) {
    const a = fretX(n - 1)
    const w = fretX(n) - a
    const h = boardHalf(a) * (n === 12 ? 0.86 : 0.66)
    const fin = new THREE.Shape()
    fin.moveTo(a + w * 0.14, -h)
    fin.lineTo(a + w * 0.86, -h)
    fin.quadraticCurveTo(a + w * 0.72, h * 0.1, a + w * 0.86, h)
    fin.quadraticCurveTo(a + w * 0.3, h * 0.5, a + w * 0.14, -h)
    add(new THREE.ShapeGeometry(fin, 12), pearl, 0, 0, 0.0025).castShadow = false
  }

  // Mão da guitarra, inclinada para trás, com seis tarraxas em linha.
  const head = new THREE.Group()
  head.rotation.y = -0.16
  head.position.set(-0.07, 0, -0.03)
  group.add(head)
  const headShape = roundedPolygon(
    [[0.02, -boardHalf(0)], [-0.28, -0.56], [-1.75, -0.4], [-2.5, 0.16], [-1.95, 0.2], [-1.15, 0.25], [-0.4, 0.42], [0.02, boardHalf(0)]],
    [0.03, 0.12, 0.18, 0.05, 0.2, 0.4, 0.15, 0.03],
  )
  add(extrude(headShape, 0.1, 0.03, 3), [paint, paint], 0, 0, -0.16, head)
  add(extrude(headShape, 0.004, 0.014, 2), [paint, trim], 0, 0, -0.03, head)
  const posts: P[] = Array.from({ length: 6 }, (_, i) => [-0.42 - i * 0.235, -0.29 + i * 0.052])
  for (const [x, y] of posts) {
    const post = add(cyl(0.042, 0.16), chrome, x, y, 0.05, head)
    post.rotation.x = Math.PI / 2
    const ring = add(cyl(0.075, 0.03), chrome, x, y, -0.008, head)
    ring.rotation.x = Math.PI / 2
    add(cyl(0.018, 0.3, 10), chrome, x, y - 0.3, -0.12, head)
    const key = add(new THREE.CapsuleGeometry(0.052, 0.07, 6, 14), chrome, x, y - 0.45, -0.12, head)
    key.rotation.z = Math.PI / 2
    key.scale.z = 0.5
  }

  // Captadores.
  for (const x of [4.98, 5.93]) {
    add(new RoundedBoxGeometry(0.42, 1.16, 0.09, 3, 0.035), black, x, 0, -0.17)
    for (const dx of [-0.085, 0.085]) {
      add(new RoundedBoxGeometry(0.155, 1.0, 0.12, 3, 0.04), black, x + dx, 0, -0.1)
      for (let i = 0; i < 6; i++) add(cyl(0.028, 0.02, 14), chrome, x + dx, stringY(i, x), -0.035).rotation.x = Math.PI / 2
    }
  }
  // Ponte e cordal.
  add(new RoundedBoxGeometry(0.2, 1.16, 0.13, 3, 0.04), chrome, SCALE + 0.02, 0, -0.1)
  for (let i = 0; i < 6; i++) add(new RoundedBoxGeometry(0.13, 0.09, 0.1, 2, 0.015), nickel, SCALE + 0.01, stringY(i, SCALE), 0.0)
  add(new RoundedBoxGeometry(0.22, 1.2, 0.17, 4, 0.07), chrome, SCALE + 0.5, 0, -0.1)
  for (const [x, y] of [[SCALE + 0.02, 0.64], [SCALE + 0.02, -0.64], [SCALE + 0.5, 0.68], [SCALE + 0.5, -0.68]] as P[])
    add(cyl(0.085, 0.14, 24), chrome, x, y, -0.13).rotation.x = Math.PI / 2

  // Botões, chave e jack.
  for (const [x, y] of def.knobs) {
    add(new THREE.CylinderGeometry(0.12, 0.14, 0.17, 28), black, x, y, -0.1).rotation.x = Math.PI / 2
    add(cyl(0.1, 0.012, 24), chrome, x, y, -0.01).rotation.x = Math.PI / 2
    add(new THREE.BoxGeometry(0.018, 0.09, 0.008), bone, x, y + 0.045, 0.0)
  }
  add(cyl(0.09, 0.03, 24), chrome, ...def.toggle, -0.17).rotation.x = Math.PI / 2
  const lever = add(new THREE.CapsuleGeometry(0.025, 0.16, 6, 10), chrome, def.toggle[0], def.toggle[1], -0.07)
  lever.rotation.set(Math.PI / 2, 0, 0.35)
  add(new THREE.SphereGeometry(0.045, 16, 12), bone, def.toggle[0] - 0.03, def.toggle[1] + 0.0, 0.03)
  add(cyl(0.09, 0.05, 6), chrome, ...def.jack, -0.17).rotation.x = Math.PI / 2

  const fixed = new Set<THREE.Object3D>()
  // Cordas: a parte que vibra é deformada no shader.
  const strings: StringMesh[] = []
  const radii = [0.0165, 0.0145, 0.012, 0.0095, 0.0075, 0.0065]
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: i < 3 ? '#c9b48c' : '#dfe3ea', metalness: 0.9, roughness: 0.3 })
    const uniforms = { uAmp: { value: 0 }, uTime: { value: 0 }, uFrom: { value: 0 }, uGlow: { value: 0 }, uErro: { value: 0 } }
    const a = new THREE.Vector3(0, stringY(i, 0), STRING_Z - 0.012)
    const b = new THREE.Vector3(SCALE, stringY(i, SCALE), STRING_Z)
    const len = a.distanceTo(b)
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms)
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uAmp; uniform float uTime; uniform float uFrom;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float along = position.y / ${len.toFixed(4)} + 0.5;
          float t = clamp((along - uFrom) / max(0.001, 1.0 - uFrom), 0.0, 1.0);
          float w = uAmp * (sin(3.14159 * t) * sin(uTime * 62.0) + 0.35 * sin(6.28318 * t) * sin(uTime * 97.0));
          transformed.x += w; transformed.z += w * 0.35;`)
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uGlow; uniform float uErro;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.78, 0.35) * uGlow * (1.0 - uErro) + vec3(1.6, 0.06, 0.04) * uErro;')
    }
    const geo = new THREE.CylinderGeometry(radii[i], radii[i], len, 8, 48, true)
    const m = add(geo, mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
    m.frustumCulled = false
    fixed.add(m)
    strings.push({ uniforms })

    const piece = (p: THREE.Vector3, q: THREE.Vector3) => {
      const s = add(cyl(radii[i], p.distanceTo(q), 6), chrome)
      s.position.copy(p).add(q).multiplyScalar(0.5)
      s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize())
    }
    head.updateMatrix()
    const post = new THREE.Vector3(posts[i][0], posts[i][1] + 0.04, 0.07).applyMatrix4(head.matrix)
    piece(a, post)
    piece(b, new THREE.Vector3(SCALE + 0.5, stringY(i, SCALE), 0))
  }
  join(group, fixed)
  return { group, strings }
}

/** Une as peças paradas de mesmo material: de ~150 chamadas de desenho para menos de 20. */
function join(group: THREE.Group, keep: Set<THREE.Object3D>) {
  group.updateMatrixWorld(true)
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>()
  const old: THREE.Mesh[] = []
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || keep.has(o)) return
    old.push(o)
    const flat = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld) as THREE.BufferGeometry
    const parts: [THREE.Material, THREE.BufferGeometry][] = Array.isArray(o.material)
      ? (o.geometry as THREE.BufferGeometry).groups.map((g) => {
          const part = new THREE.BufferGeometry()
          for (const [name, a] of Object.entries(flat.attributes) as [string, THREE.BufferAttribute][])
            part.setAttribute(name, new THREE.BufferAttribute(a.array.slice(g.start * a.itemSize, (g.start + g.count) * a.itemSize), a.itemSize))
          return [(o.material as THREE.Material[])[g.materialIndex ?? 0], part]
        })
      : [[o.material, flat]]
    for (const [m, g] of parts) {
      g.clearGroups()
      buckets.set(m, [...(buckets.get(m) ?? []), g])
    }
  })
  for (const o of old) {
    o.removeFromParent()
    o.geometry.dispose()
  }
  for (const [material, list] of buckets) {
    const mesh = new THREE.Mesh(mergeGeometries(list), material)
    list.forEach((g) => g.dispose())
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
}
