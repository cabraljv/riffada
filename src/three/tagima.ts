import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { extrude, splineShape, type P } from './geometry'
import { woodTexture } from './guitar-model'

/**
 * Mão e começo do braço de uma Tagima TG-510, medidos em foto de frente. A unidade é a largura da pestana (42 mm).
 * Pestana em x=0, mão para x negativo, tarraxas embaixo e 6ª corda perto delas, como no resto do app.
 */
const foto = (px: number, py: number): P => [(187 - px) / 142, (py - 403) / 142]
const CONTORNO = [
  [187, 332], [222, 325], [252, 300], [280, 285], [330, 291], [500, 338], [660, 384], [770, 418], [812, 452], [823, 500], [808, 546],
  [775, 557], [725, 547], [660, 532], [600, 533], [540, 547], [480, 556], [420, 545], [355, 508], [300, 483], [250, 474], [187, 473],
].map(([x, y]) => foto(x, y))
const PINOS = [[311, 341], [391, 365], [471, 390], [552, 412], [634, 436], [716, 460]].map(([x, y]) => foto(x, y))
const CORDA_Y = [345, 367, 391, 414, 437, 463].map((y) => (y - 403) / 142)
const ESCALA = 648 / 42
const traste = (n: number) => ESCALA * (1 - 2 ** (-n / 12))
/** Tampo da mão, abaixo da escala como nas Fender. */
const TAMPO = -0.2
const CORDA_Z = 0.075

/** Centro da borboleta de cada tarraxa. */
export const BORBOLETA = PINOS.map(([x, y]) => ({ x: x - 0.26, y: y - 0.5 }))
export const cordaEm = (i: number, x: number) => CORDA_Y[i] * (1 + Math.max(0, x) * 0.028)
export const CORES_CORDA = ['#ff4257', '#ffd21f', '#35b6ff', '#ff9430', '#6be04c', '#c65bff']

export type CordaViva = { mat: THREE.MeshStandardMaterial; metal: THREE.Color; cor: THREE.Color; amp: { value: number }; tempo: { value: number } }
export type Tarraxa = { grupo: THREE.Group; mat: THREE.MeshPhysicalMaterial }

const cil = (r: number, h: number, seg = 28, r2 = r) => new THREE.CylinderGeometry(r, r2, h, seg)

export function montaTagima(): { grupo: THREE.Group; tarraxas: Tarraxa[]; cordas: CordaViva[]; letreiro: THREE.Mesh } {
  const grupo = new THREE.Group()
  const veio = woodTexture('#d9a157', '#7d4a18', 1024, 512)
  veio.repeat.set(0.16, 0.3)
  const bordo = new THREE.MeshPhysicalMaterial({ map: veio, roughness: 0.5, clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.7 })
  const escuro = woodTexture('#33211a', '#0d0705', 1024, 256)
  escuro.repeat.set(0.16, 0.8)
  const jacaranda = new THREE.MeshStandardMaterial({ map: escuro, roughness: 0.66 })
  const cromo = new THREE.MeshStandardMaterial({ color: '#b4b9c4', metalness: 1, roughness: 0.2 })
  const niquel = new THREE.MeshStandardMaterial({ color: '#c9c3b2', metalness: 1, roughness: 0.28 })
  const preto = new THREE.MeshPhysicalMaterial({ color: '#0f1014', roughness: 0.4, clearcoat: 0.5 })
  const perola = new THREE.MeshPhysicalMaterial({ color: '#f3efe4', roughness: 0.25, clearcoat: 1, iridescence: 0.5 })
  const poe = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, pai: THREE.Object3D = grupo) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    pai.add(m)
    return m
  }
  const deitado = (m: THREE.Mesh) => {
    m.rotation.x = Math.PI / 2
    return m
  }

  // Mão: uma peça só de bordo, com as bordas quebradas na lixa.
  poe(extrude(splineShape(CONTORNO, 0.42), 0.26, 0.045, 5, 6), bordo, 0, 0, TAMPO - 0.305)
  // Braço por baixo da escala, com a voluta emendando na mão.
  const meia = (x: number) => 0.5 + x * 0.0156
  const FIM = 11
  const tabua = (x0: number, folga: number) => new THREE.Shape([[x0, -meia(x0) + folga], [FIM, -meia(FIM) + folga], [FIM, meia(FIM) - folga], [x0, meia(x0) - folga]].map(([x, y]) => new THREE.Vector2(x, y)))
  poe(extrude(tabua(-0.02, 0.05), 0.2, 0.05, 4), bordo, 0, 0, -0.42)
  poe(extrude(tabua(0, 0.015), 0.12, 0.015, 3), jacaranda, 0, 0, -0.135)
  for (let n = 1; traste(n) < FIM; n++) {
    const m = poe(cil(0.028, meia(traste(n)) * 2 - 0.03, 12), cromo, traste(n), 0, 0.006)
    m.scale.z = 1.2
  }
  for (const n of [3, 5, 7, 9]) deitado(poe(cil(0.075, 0.01), perola, (traste(n) + traste(n - 1)) / 2, 0, 0.002))
  poe(new RoundedBoxGeometry(0.13, 1.0, 0.26, 3, 0.025), preto, -0.055, 0, -0.055)
  // Furo do tensor: um rasgo oval no pé da mão.
  const furo = poe(new THREE.SphereGeometry(0.1, 24, 16), preto, -0.27, 0.0, TAMPO + 0.012)
  furo.scale.set(1.75, 0.68, 0.12)
  const borda = poe(new THREE.TorusGeometry(0.1, 0.012, 8, 40), new THREE.MeshStandardMaterial({ color: '#8a5a26', roughness: 0.7 }), -0.27, 0, TAMPO + 0.004)
  borda.scale.set(1.75, 0.68, 0.6)

  // Rebaixador da 2ª e da 1ª corda.
  const [rx] = foto(413, 450)
  const ry = (CORDA_Y[4] + CORDA_Y[5]) / 2 - 0.012
  poe(new RoundedBoxGeometry(0.15, 0.25, 0.035, 2, 0.012), cromo, rx, ry, TAMPO + 0.165)
  deitado(poe(cil(0.035, 0.17), cromo, rx, ry, TAMPO + 0.08))
  deitado(poe(cil(0.05, 0.02), niquel, rx, ry, TAMPO + 0.19))

  // Borboleta da tarraxa: octógono mais largo do lado de fora.
  const asa = new THREE.Shape(([[-0.1, 0.17], [0.1, 0.17], [0.215, 0.05], [0.215, -0.06], [0.13, -0.17], [-0.13, -0.17], [-0.215, -0.06], [-0.215, 0.05]] as P[]).map(([x, y]) => new THREE.Vector2(x, y)))
  const tarraxas = PINOS.map(([x, y], i): Tarraxa => {
    deitado(poe(cil(0.165, 0.035, 36), cromo, x, y, TAMPO + 0.012))
    const porca = deitado(poe(cil(0.128, 0.075, 6, 0.135), cromo, x, y, TAMPO + 0.055))
    porca.rotation.y = 0.3 + i * 0.4
    deitado(poe(cil(0.074, 0.13), cromo, x, y, TAMPO + 0.13))
    deitado(poe(cil(0.05, 0.1), cromo, x, y, TAMPO + 0.22))
    poe(new THREE.SphereGeometry(0.066, 24, 16), cromo, x, y, TAMPO + 0.28).scale.z = 0.7
    // Caixa da engrenagem, atrás da mão.
    poe(new RoundedBoxGeometry(0.4, 0.36, 0.17, 3, 0.05), cromo, x - 0.08, y - 0.1, TAMPO - 0.42)
    const b = BORBOLETA[i]
    const g = new THREE.Group()
    g.position.set(b.x, b.y, TAMPO - 0.4)
    grupo.add(g)
    poe(cil(0.04, 0.36), cromo, 0, 0.3, 0, g)
    poe(cil(0.062, 0.05), cromo, 0, 0.2, 0, g)
    const mat = new THREE.MeshPhysicalMaterial({ color: '#6b707d', metalness: 1, roughness: 0.24, clearcoat: 0.35, emissive: '#000000' })
    // De leve inclinada, como fica na guitarra: de frente ela só refletiria a luz.
    poe(extrude(asa, 0.05, 0.05, 6), mat, 0, 0, -0.03, g)
    g.rotation.y = [0.35, -0.22, 0.5, 0.18, -0.4, 0.3][i]
    return { grupo: g, mat }
  })

  const RAIO = [0.0235, 0.0195, 0.0155, 0.012, 0.0098, 0.0085]
  const cordas = PINOS.map(([px, py], i): CordaViva => {
    const mat = new THREE.MeshStandardMaterial({ color: i < 3 ? '#a8946c' : '#b9bdc6', metalness: 0.85, roughness: 0.3, emissive: CORES_CORDA[i], emissiveIntensity: 0.3 })
    const amp = { value: 0 }
    const tempo = { value: 0 }
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uAmp: amp, uTempo: tempo })
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uAmp; uniform float uTempo;')
        // Só o pedaço depois da pestana vibra.
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float v = smoothstep(0.0, 4.5, transformed.x) * uAmp;
          transformed.y += v * sin(uTempo * 71.0);
          transformed.z += v * 0.4 * sin(uTempo * 57.0);`)
    }
    const y0 = cordaEm(i, 0)
    const z1 = TAMPO + 0.2
    const caminho = new THREE.CurvePath<THREE.Vector3>()
    const pontos = [new THREE.Vector3(FIM, cordaEm(i, FIM), CORDA_Z + 0.03), new THREE.Vector3(0, y0, CORDA_Z), new THREE.Vector3(-0.11, y0, CORDA_Z - 0.01)]
    if (i > 3) pontos.push(new THREE.Vector3(rx, y0 - 0.005, TAMPO + 0.135))
    // Entra tangente ao pino, pelo lado de dentro.
    pontos.push(new THREE.Vector3(px, py + 0.058, z1))
    for (let k = 1; k < pontos.length; k++) caminho.add(new THREE.LineCurve3(pontos[k - 1], pontos[k]))
    const tubo = poe(new THREE.TubeGeometry(caminho as unknown as THREE.Curve<THREE.Vector3>, 160, RAIO[i], 8), mat, 0, 0, 0)
    tubo.frustumCulled = false
    // Voltas da corda no pino.
    for (let k = 0; k < 4; k++) poe(new THREE.TorusGeometry(0.056, RAIO[i], 8, 32), mat, px, py, z1 - k * RAIO[i] * 1.9)
    const cor = new THREE.Color(CORES_CORDA[i])
    return { mat, metal: mat.color.clone().lerp(cor, 0.4), cor, amp, tempo }
  })

  const letreiro = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }))
  letreiro.position.set(...foto(545, 498), TAMPO + 0.004)
  grupo.add(letreiro)
  return { grupo, tarraxas, cordas, letreiro }
}
