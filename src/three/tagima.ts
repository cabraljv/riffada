import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { extrude, splineShape, type P } from './geometry'
import { woodTexture } from './guitar-model'

/**
 * Headstock and first frets of a Tagima TG-510, measured on a photo taken from the front. The unit is the width of the
 * nut (42 mm). Nut at x=0, headstock toward negative x, tuner pegs at the bottom with the 6th string close to them, as
 * in the rest of the app.
 */
const photo = (px: number, py: number): P => [(187 - px) / 142, (py - 403) / 142]
const OUTLINE = [
  [187, 332], [222, 325], [252, 300], [280, 285], [330, 291], [500, 338], [660, 384], [770, 418], [812, 452], [823, 500], [808, 546],
  [775, 557], [725, 547], [660, 532], [600, 533], [540, 547], [480, 556], [420, 545], [355, 508], [300, 483], [250, 474], [187, 473],
].map(([x, y]) => photo(x, y))
const PINS = [[311, 341], [391, 365], [471, 390], [552, 412], [634, 436], [716, 460]].map(([x, y]) => photo(x, y))
const STRING_YS = [345, 367, 391, 414, 437, 463].map((y) => (y - 403) / 142)
const SCALE_LENGTH = 648 / 42
const fretPos = (n: number) => SCALE_LENGTH * (1 - 2 ** (-n / 12))
/** Face of the headstock, below the fretboard as on Fenders. */
const TOP_Z = -0.2
const STRING_Z = 0.075

/** Center of the button of each tuner peg. */
export const BUTTON_Z = PINS.map(([x, y]) => ({ x: x - 0.26, y: y - 0.5 }))
export const stringAt = (i: number, x: number) => STRING_YS[i] * (1 + Math.max(0, x) * 0.028)
export const STRING_COLORS = ['#ff4257', '#ffd21f', '#35b6ff', '#ff9430', '#6be04c', '#c65bff']

export type LiveString = { mat: THREE.MeshStandardMaterial; metal: THREE.Color; color: THREE.Color; amp: { value: number }; time: { value: number } }
export type Peg = { group: THREE.Group; mat: THREE.MeshPhysicalMaterial }

const cyl = (r: number, h: number, sec = 28, r2 = r) => new THREE.CylinderGeometry(r, r2, h, sec)

export function buildTagima(): { group: THREE.Group; pegs: Peg[]; strings: LiveString[]; lettering: THREE.Mesh } {
  const group = new THREE.Group()
  const woodGrain = woodTexture('#d9a157', '#7d4a18', 1024, 512)
  woodGrain.repeat.set(0.16, 0.3)
  const maple = new THREE.MeshPhysicalMaterial({ map: woodGrain, roughness: 0.5, clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.7 })
  const dark = woodTexture('#33211a', '#0d0705', 1024, 256)
  dark.repeat.set(0.16, 0.8)
  const rosewood = new THREE.MeshStandardMaterial({ map: dark, roughness: 0.66 })
  const chrome = new THREE.MeshStandardMaterial({ color: '#b4b9c4', metalness: 1, roughness: 0.2 })
  const nickel = new THREE.MeshStandardMaterial({ color: '#c9c3b2', metalness: 1, roughness: 0.28 })
  const black = new THREE.MeshPhysicalMaterial({ color: '#0f1014', roughness: 0.4, clearcoat: 0.5 })
  const pearl = new THREE.MeshPhysicalMaterial({ color: '#f3efe4', roughness: 0.25, clearcoat: 1, iridescence: 0.5 })
  const put = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  const lying = (m: THREE.Mesh) => {
    m.rotation.x = Math.PI / 2
    return m
  }

  // Headstock: a single piece of maple, with the edges sanded down.
  put(extrude(splineShape(OUTLINE, 0.42), 0.26, 0.045, 5, 6), maple, 0, 0, TOP_Z - 0.305)
  // Neck under the fretboard, with the volute joining the headstock.
  const halfWidth = (x: number) => 0.5 + x * 0.0156
  const END_X = 11
  const neckShape = (x0: number, slack: number) => new THREE.Shape([[x0, -halfWidth(x0) + slack], [END_X, -halfWidth(END_X) + slack], [END_X, halfWidth(END_X) - slack], [x0, halfWidth(x0) - slack]].map(([x, y]) => new THREE.Vector2(x, y)))
  put(extrude(neckShape(-0.02, 0.05), 0.2, 0.05, 4), maple, 0, 0, -0.42)
  put(extrude(neckShape(0, 0.015), 0.12, 0.015, 3), rosewood, 0, 0, -0.135)
  for (let n = 1; fretPos(n) < END_X; n++) {
    const m = put(cyl(0.028, halfWidth(fretPos(n)) * 2 - 0.03, 12), chrome, fretPos(n), 0, 0.006)
    m.scale.z = 1.2
  }
  for (const n of [3, 5, 7, 9]) lying(put(cyl(0.075, 0.01), pearl, (fretPos(n) + fretPos(n - 1)) / 2, 0, 0.002))
  put(new RoundedBoxGeometry(0.13, 1.0, 0.26, 3, 0.025), black, -0.055, 0, -0.055)
  // Truss rod hole: an oval slot at the base of the headstock.
  const hole = put(new THREE.SphereGeometry(0.1, 24, 16), black, -0.27, 0.0, TOP_Z + 0.012)
  hole.scale.set(1.75, 0.68, 0.12)
  const edge = put(new THREE.TorusGeometry(0.1, 0.012, 8, 40), new THREE.MeshStandardMaterial({ color: '#8a5a26', roughness: 0.7 }), -0.27, 0, TOP_Z + 0.004)
  edge.scale.set(1.75, 0.68, 0.6)

  // String tree for the 2nd and the 1st string.
  const [rx] = photo(413, 450)
  const ry = (STRING_YS[4] + STRING_YS[5]) / 2 - 0.012
  put(new RoundedBoxGeometry(0.15, 0.25, 0.035, 2, 0.012), chrome, rx, ry, TOP_Z + 0.165)
  lying(put(cyl(0.035, 0.17), chrome, rx, ry, TOP_Z + 0.08))
  lying(put(cyl(0.05, 0.02), nickel, rx, ry, TOP_Z + 0.19))

  // Tuner peg button: an octagon, wider on the outer side.
  const button = new THREE.Shape(([[-0.1, 0.17], [0.1, 0.17], [0.215, 0.05], [0.215, -0.06], [0.13, -0.17], [-0.13, -0.17], [-0.215, -0.06], [-0.215, 0.05]] as P[]).map(([x, y]) => new THREE.Vector2(x, y)))
  const pegs = PINS.map(([x, y], i): Peg => {
    lying(put(cyl(0.165, 0.035, 36), chrome, x, y, TOP_Z + 0.012))
    const nut = lying(put(cyl(0.128, 0.075, 6, 0.135), chrome, x, y, TOP_Z + 0.055))
    nut.rotation.y = 0.3 + i * 0.4
    lying(put(cyl(0.074, 0.13), chrome, x, y, TOP_Z + 0.13))
    lying(put(cyl(0.05, 0.1), chrome, x, y, TOP_Z + 0.22))
    put(new THREE.SphereGeometry(0.066, 24, 16), chrome, x, y, TOP_Z + 0.28).scale.z = 0.7
    // Gear housing, behind the headstock.
    put(new RoundedBoxGeometry(0.4, 0.36, 0.17, 3, 0.05), chrome, x - 0.08, y - 0.1, TOP_Z - 0.42)
    const b = BUTTON_Z[i]
    const g = new THREE.Group()
    g.position.set(b.x, b.y, TOP_Z - 0.4)
    group.add(g)
    put(cyl(0.04, 0.36), chrome, 0, 0.3, 0, g)
    put(cyl(0.062, 0.05), chrome, 0, 0.2, 0, g)
    const mat = new THREE.MeshPhysicalMaterial({ color: '#6b707d', metalness: 1, roughness: 0.24, clearcoat: 0.35, emissive: '#000000' })
    // Slightly tilted, as it sits on the guitar: seen straight on it would only reflect the light.
    put(extrude(button, 0.05, 0.05, 6), mat, 0, 0, -0.03, g)
    g.rotation.y = [0.35, -0.22, 0.5, 0.18, -0.4, 0.3][i]
    return { group: g, mat }
  })

  const RADIUS = [0.0235, 0.0195, 0.0155, 0.012, 0.0098, 0.0085]
  const strings = PINS.map(([px, py], i): LiveString => {
    const mat = new THREE.MeshStandardMaterial({ color: i < 3 ? '#a8946c' : '#b9bdc6', metalness: 0.85, roughness: 0.3, emissive: STRING_COLORS[i], emissiveIntensity: 0.3 })
    const amp = { value: 0 }
    const time = { value: 0 }
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uAmp: amp, uTime: time })
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uAmp; uniform float uTime;')
        // Only the part past the nut vibrates.
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float v = smoothstep(0.0, 4.5, transformed.x) * uAmp;
          transformed.y += v * sin(uTime * 71.0);
          transformed.z += v * 0.4 * sin(uTime * 57.0);`)
    }
    const y0 = stringAt(i, 0)
    const z1 = TOP_Z + 0.2
    const path = new THREE.CurvePath<THREE.Vector3>()
    const points = [new THREE.Vector3(END_X, stringAt(i, END_X), STRING_Z + 0.03), new THREE.Vector3(0, y0, STRING_Z), new THREE.Vector3(-0.11, y0, STRING_Z - 0.01)]
    if (i > 3) points.push(new THREE.Vector3(rx, y0 - 0.005, TOP_Z + 0.135))
    // Enters tangent to the post, on the inner side.
    points.push(new THREE.Vector3(px, py + 0.058, z1))
    for (let k = 1; k < points.length; k++) path.add(new THREE.LineCurve3(points[k - 1], points[k]))
    const tubeMesh = put(new THREE.TubeGeometry(path as unknown as THREE.Curve<THREE.Vector3>, 160, RADIUS[i], 8), mat, 0, 0, 0)
    tubeMesh.frustumCulled = false
    // Turns of the string around the post.
    for (let k = 0; k < 4; k++) put(new THREE.TorusGeometry(0.056, RADIUS[i], 8, 32), mat, px, py, z1 - k * RADIUS[i] * 1.9)
    const color = new THREE.Color(STRING_COLORS[i])
    return { mat, metal: mat.color.clone().lerp(color, 0.4), color, amp, time }
  })

  const lettering = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }))
  lettering.position.set(...photo(545, 498), TOP_Z + 0.004)
  group.add(lettering)
  return { group, pegs, strings, lettering }
}
