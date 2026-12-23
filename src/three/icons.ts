import * as THREE from 'three'
import type { IconName } from '../types/icon'
import type { P } from './geometry'
import { C, ease, fade, hop, Kit, mat, span, trip, wave, wobble } from './icon-kit'

export type IconDef = { build: (k: Kit) => (t: number) => void; dur?: number; zoom?: number }

const starPts = (n: number, a: number, b: number): P[] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? b : a
    const an = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2
    return [Math.cos(an) * r, Math.sin(an) * r]
  })

const pickShape = (s = 1) => {
  const p = new THREE.Shape()
  p.moveTo(0, -1.02 * s)
  p.bezierCurveTo(0.3 * s, -1.02 * s, 0.95 * s, 0.1 * s, 0.92 * s, 0.5 * s)
  p.bezierCurveTo(0.88 * s, 0.86 * s, 0.4 * s, 0.86 * s, 0, 0.86 * s)
  p.bezierCurveTo(-0.4 * s, 0.86 * s, -0.88 * s, 0.86 * s, -0.92 * s, 0.5 * s)
  p.bezierCurveTo(-0.95 * s, 0.1 * s, -0.3 * s, -1.02 * s, 0, -1.02 * s)
  return p
}

const flameProfile = (s: number): P[] => [[0.001, -0.8 * s], [0.34 * s, -0.74 * s], [0.56 * s, -0.45 * s], [0.55 * s, -0.12 * s], [0.4 * s, 0.22 * s], [0.2 * s, 0.6 * s], [0.07 * s, 0.9 * s], [0.001, 1.02 * s]]
const BOLT: P[] = [[0.18, 1.05], [-0.62, -0.12], [-0.08, -0.12], [-0.3, -1.05], [0.62, 0.22], [0.08, 0.22], [0.42, 1.05]]

function flame(k: Kit, size: number, at: [number, number, number], parent?: THREE.Object3D) {
  const g = k.group({ at, in: parent })
  k.lathe(flameProfile(size), mat(C.blood, 'light'), { in: g })
  // Línguas laterais: sem elas a silhueta vira uma gota.
  k.lathe(flameProfile(size * 0.62), mat(C.blood, 'light'), { in: g, at: [-0.46 * size, -0.28 * size, 0], rot: [0, 0, 0.26] })
  k.lathe(flameProfile(size * 0.52), mat(C.blood, 'light'), { in: g, at: [0.47 * size, -0.36 * size, 0], rot: [0, 0, -0.3] })
  k.lathe(flameProfile(size * 0.72), mat(C.orange, 'light'), { in: g, at: [0.02, -0.18 * size, 0.27 * size] })
  k.lathe(flameProfile(size * 0.42), mat(C.sulfur, 'light'), { in: g, at: [0.04, -0.36 * size, 0.48 * size] })
  return g
}

function ampBox(k: Kit, w: number, h: number, d: number, at: [number, number, number], parent?: THREE.Object3D) {
  const g = k.group({ at, in: parent })
  k.box(w, h, d, mat(C.black), { in: g }, 0.08)
  k.box(w * 0.86, h * 0.8, 0.05, mat(C.graphite, 'fabric'), { at: [0, -h * 0.02, d / 2], in: g }, 0.04)
  return g
}

export const ICONS: Record<IconName, IconDef> = {
  garage: {
    build(k) {
      k.box(2, 1.35, 1.3, mat(C.bone), { at: [0, -0.2, 0] }, 0.05)
      k.plate([[-1.18, 0], [0, 0.72], [1.18, 0]], 0.06, 1.42, mat(C.blood), { at: [0, 0.48, 0] }, 0.05)
      k.box(1.42, 1.02, 0.08, mat(C.black), { at: [0, -0.34, 0.64] }, 0.02)
      const amp = ampBox(k, 0.62, 0.62, 0.3, [0.2, -0.5, 0.6])
      k.ball(0.05, mat(C.blood, 'light'), { at: [0.2, 0.24, 0.17], in: amp })
      k.cyl(0.2, 0.04, mat(C.steel, 'metal'), { at: [0, -0.04, 0.18], rot: [Math.PI / 2, 0, 0], in: amp })
      const door = k.group({ at: [0, 0.18, 0.86] })
      const slats = Array.from({ length: 5 }, (_, i) => k.box(1.4, 0.185, 0.07, mat(C.green), { at: [0, -0.1 - i * 0.2, 0], in: door }, 0.03))
      k.box(2.3, 0.1, 1.9, mat(C.graphite), { at: [0, -0.92, 0.15] }, 0.04)
      return (t) => {
        const open = trip(t, 0.25, 0.75)
        slats.forEach((s, i) => (s.position.y = -0.1 - i * 0.2 * (1 - open * 0.92)))
        amp.scale.setScalar(1 + 0.08 * open * Math.abs(wave(t, 5)))
      }
    }, dur: 2.4, zoom: 0.92,
  },
  bar: {
    build(k) {
      const mug = k.group()
      k.cyl(0.62, 1.35, mat('#ffb52e', 'plastico'), { at: [-0.12, -0.2, 0], in: mug }, 0.64)
      k.cyl(0.7, 0.16, mat(C.bone), { at: [-0.12, -0.9, 0], in: mug })
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        k.pill(0.075, 0.85, mat('#ffd772'), { at: [-0.12 + Math.cos(a) * 0.63, -0.25, Math.sin(a) * 0.63], in: mug })
      }
      k.ring(0.36, 0.1, mat(C.bone), { at: [0.62, -0.2, 0], in: mug, rot: [0, 0, -Math.PI / 2] }, Math.PI)
      const foam = k.group({ at: [-0.12, 0.52, 0], in: mug })
      k.cyl(0.68, 0.18, mat('#fffaf0'), { in: foam })
      ;[[-0.4, 0.12, 0.25, 0.3], [0.05, 0.2, 0.3, 0.34], [0.42, 0.1, 0.1, 0.28], [0, 0.18, -0.35, 0.34], [-0.35, 0.14, -0.2, 0.28], [0.0, 0.32, 0, 0.32]].forEach(([x, y, z, r]) => k.ball(r, mat('#fffaf0'), { at: [x, y, z], in: foam }))
      k.pill(0.09, 0.3, mat('#fffaf0'), { at: [-0.5, -0.12, 0.52], in: foam })
      return (t) => {
        mug.rotation.z = 0.32 * trip(t, 0.35, 0.6) + 0.06 * wobble(t, 4)
        mug.position.y = 0.16 * fade(t)
        foam.scale.y = 1 + 0.18 * wobble(t, 3)
      }
    }, dur: 1.7,
  },
  club: {
    build(k) {
      k.cyl(1.05, 0.2, mat(C.purple), { at: [0, -0.92, 0] })
      k.cyl(0.9, 0.05, mat(C.wood), { at: [0, -0.8, 0] })
      const st = k.group({ at: [0, -0.76, 0] })
      k.cyl(0.36, 0.07, mat(C.black), { at: [0, 0.03, 0], in: st })
      k.cyl(0.035, 1.3, mat(C.steel, 'metal'), { at: [0, 0.68, 0], in: st })
      const head = k.group({ at: [0, 1.36, 0], rot: [0.5, 0, 0], in: st })
      k.cyl(0.1, 0.42, mat(C.black), { at: [0, 0.02, 0], in: head }, 0.15)
      k.ball(0.22, mat(C.steel, 'metal'), { at: [0, 0.32, 0], in: head })
      k.ring(0.19, 0.03, mat(C.sulfur, 'metal'), { at: [0, 0.22, 0], rot: [Math.PI / 2, 0, 0], in: head })
      k.tube([[-0.78, -0.8, -0.35], [-0.82, 0.4, -0.35], [-0.86, 1.1, -0.28], [-0.72, 1.2, -0.2]], 0.035, mat(C.steel, 'metal'))
      const lamp = k.group({ at: [-0.66, 1.08, -0.18], rot: [0, 0, 0.6] })
      k.cyl(0.24, 0.36, mat(C.black), { in: lamp }, 0.14)
      k.cyl(0.2, 0.03, mat(C.sulfur, 'light'), { at: [0, -0.18, 0], in: lamp })
      return (t) => {
        st.rotation.z = -0.35 * wobble(t, 2)
        lamp.rotation.z = 0.6 + 0.3 * wave(t) * (1 - t)
      }
    }, dur: 1.8, zoom: 0.95,
  },
  theater: {
    build(k) {
      k.box(2.2, 0.24, 1, mat(C.wood), { at: [0, -0.88, 0.1] })
      k.box(0.26, 1.7, 0.5, mat(C.gold), { at: [-0.98, 0, 0] })
      k.box(0.26, 1.7, 0.5, mat(C.gold), { at: [0.98, 0, 0] })
      k.box(2.3, 0.3, 0.55, mat(C.gold), { at: [0, 0.92, 0] })
      k.ball(0.2, mat(C.bone), { at: [0, 1.08, 0.16] })
      k.box(1.8, 1.7, 0.08, mat(C.purple, 'fabric'), { at: [0, 0, -0.18] })
      const star = k.plate(starPts(5, 0.42, 0.2), 0.04, 0.1, mat(C.sulfur, 'light'), { at: [0, -0.05, -0.02] })
      const side = [-1, 1].map((s) => {
        const g = k.group({ at: [s * 0.86, 0, 0.14] })
        for (let i = 0; i < 5; i++) k.pill(0.1, 1.4, mat(i % 2 ? '#c92a22' : C.blood, 'fabric'), { at: [-s * (0.08 + i * 0.165), -0.02, i % 2 ? 0 : 0.05], in: g })
        return g
      })
      for (let i = 0; i < 6; i++) k.ball(0.15, mat(C.blood, 'fabric'), { at: [-0.72 + i * 0.288, 0.72, 0.24], scale: [1, 0.75, 0.6] })
      side.forEach((g) => (g.scale.x = 0.62))
      return (t) => {
        const o = trip(t, 0.3, 0.7)
        side.forEach((g) => (g.scale.x = 0.62 + (o > 0 ? -0.34 * o : 0)))
        star.rotation.z = ease(t) * Math.PI * 0.8
        star.scale.setScalar(1 + 0.35 * o)
      }
    }, dur: 2.2, zoom: 0.92,
  },
  arena: {
    build(k) {
      const oval: [number, number, number] = [1, 1, 0.8]
      k.cyl(1.3, 0.12, mat(C.graphite), { at: [0, -0.72, 0], scale: oval }, 1.3, 64)
      // Muro com colunas por fora, arquibancada em degraus por dentro.
      k.lathe([[1.12, -0.66], [1.14, -0.02], [1.2, 0.02], [1.2, 0.12], [1.06, 0.12], [1.04, 0.02], [0.96, 0.02], [0.96, -0.12], [0.86, -0.12], [0.86, -0.26], [0.76, -0.26], [0.76, -0.4], [0.64, -0.4], [0.64, -0.6]], mat(C.orange), { scale: oval })
      k.ring(0.91, 0.045, mat(C.bone), { at: [0, -0.08, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.8, 1] })
      k.ring(0.81, 0.045, mat(C.blood), { at: [0, -0.22, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.8, 1] })
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2
        k.box(0.13, 0.5, 0.06, mat(C.black), { at: [Math.sin(a) * 1.13, -0.36, Math.cos(a) * 1.13 * 0.8], rot: [0, a, 0] }, 0.05)
      }
      k.cyl(0.7, 0.04, mat(C.black), { at: [0, -0.52, 0], scale: oval })
      k.box(0.62, 0.16, 0.34, mat(C.purple), { at: [0, -0.42, -0.2] })
      const beams = [-0.2, 0, 0.2].map((x, i) => {
        const g = k.group({ at: [x, -0.34, -0.2], rot: [0, 0, -(i - 1) * 0.38] })
        k.cyl(0.025, 1.45, mat([C.green, C.sulfur, C.pink][i], 'light'), { at: [0, 0.72, 0], in: g }, 0.11)
        return g
      })
      return (t) => beams.forEach((b, i) => (b.rotation.z = -(i - 1) * 0.38 + 0.5 * wave(t + i * 0.12, 2) * fade(t)))
    }, dur: 2.2, zoom: 0.98,
  },
  festival: {
    build(k) {
      k.box(2.3, 0.3, 1.2, mat(C.black), { at: [0, -0.85, 0] })
      k.box(2.1, 0.05, 1.05, mat(C.wood), { at: [0, -0.69, 0] })
      for (const x of [-0.98, 0.98]) k.cyl(0.07, 1.6, mat(C.steel, 'metal'), { at: [x, 0.05, -0.35] })
      k.box(1.9, 1.15, 0.08, mat(C.purple), { at: [0, 0.08, -0.4] })
      k.plate([[-1.3, 0], [-1.05, 0.42], [1.05, 0.42], [1.3, 0]], 0.08, 0.9, mat(C.pink), { at: [0, 0.78, -0.1] })
      ampBox(k, 0.42, 0.55, 0.3, [-0.62, -0.4, -0.16])
      ampBox(k, 0.42, 0.55, 0.3, [0.62, -0.4, -0.16])
      const skull = k.ball(0.24, mat(C.bone), { at: [0, 0.18, -0.3], scale: [1, 1.05, 0.5] })
      for (const x of [-0.08, 0.08]) k.ball(0.06, mat(C.black), { at: [x, 0.17, -0.18] })
      const fires = [-0.92, 0.92].map((x) => flame(k, 0.46, [x, -0.32, 0.45]))
      return (t) => {
        fires.forEach((f, i) => {
          const b = fade(t)
          f.scale.set(1 + 0.1 * wave(t * 5 + i * 0.4) * b, 1 + (0.8 + 0.25 * wave(t * 6 + i * 0.3)) * b, 1)
          f.position.y = -0.32 + 0.3 * b
        })
        skull.scale.y = 1.05 + 0.1 * wobble(t, 4)
      }
    }, dur: 2, zoom: 0.92,
  },
  pick: {
    build(k) {
      const g = k.group({ rot: [0.05, -0.35, 0.18] })
      k.shape(pickShape(1), 0.16, mat(C.blood), { in: g }, 0.07)
      k.plate(BOLT, 0.02, 0.05, mat(C.bone), { at: [0, 0.12, 0.13], scale: 0.52, in: g }, 0.03)
      k.plate(BOLT, 0.02, 0.05, mat(C.bone), { at: [0, 0.12, -0.13], scale: 0.52, in: g }, 0.03)
      return (t) => {
        g.rotation.y = -0.35 + ease(t) * Math.PI * 2
        g.position.y = 0.3 * fade(t)
      }
    }, dur: 1.3,
  },
  amp: {
    build(k) {
      const cab = k.group({ at: [0, -0.35, 0] })
      k.box(1.7, 1.25, 0.85, mat(C.black), { in: cab }, 0.1)
      k.box(1.5, 1.05, 0.06, mat('#5a5f73', 'fabric'), { at: [0, 0, 0.42], in: cab }, 0.05)
      const cones = [[-0.36, 0.25], [0.36, 0.25], [-0.36, -0.25], [0.36, -0.25]].map(([x, y]) => {
        const c = k.group({ at: [x, y, 0.45], in: cab })
        k.cyl(0.225, 0.04, mat(C.black), { rot: [Math.PI / 2, 0, 0], in: c })
        k.ball(0.09, mat(C.steel, 'metal'), { at: [0, 0, 0.02], scale: [1, 1, 0.6], in: c })
        return c
      })
      const head = k.group({ at: [0, 0.55, 0] })
      k.box(1.7, 0.5, 0.75, mat(C.blood), { in: head }, 0.1)
      k.box(1.46, 0.26, 0.05, mat(C.gold, 'metal'), { at: [0, 0, 0.37], in: head }, 0.03)
      const knobs = [-0.5, -0.25, 0, 0.25].map((x) => {
        const n = k.group({ at: [x, 0, 0.42], in: head })
        k.cyl(0.08, 0.08, mat(C.black), { rot: [Math.PI / 2, 0, 0], in: n })
        k.box(0.02, 0.08, 0.03, mat(C.bone), { at: [0, 0.03, 0.04], in: n }, 0.008)
        return n
      })
      k.ball(0.06, mat(C.sulfur, 'light'), { at: [0.55, 0, 0.4], in: head })
      k.pill(0.05, 0.5, mat(C.graphite), { at: [0, 0.3, 0], rot: [0, 0, Math.PI / 2], in: head })
      return (t) => {
        const beat = Math.abs(wave(t, 3)) * fade(t)
        cones.forEach((c) => c.scale.setScalar(1 + 0.2 * beat))
        knobs.forEach((n, i) => (n.rotation.z = -2.4 * trip(span(t, i * 0.05, 1), 0.3, 0.7)))
        head.position.y = 0.55 + 0.07 * beat
      }
    }, dur: 1.8, zoom: 0.95,
  },
  metronome: {
    build(k) {
      k.put(new THREE.CylinderGeometry(0.42, 0.98, 1.8, 4, 1), mat(C.wood), { at: [0, -0.02, 0], rot: [0, Math.PI / 4, 0], scale: [1, 1, 0.72] })
      k.box(1.6, 0.2, 1.2, mat('#7d4a22'), { at: [0, -0.95, 0] })
      k.box(0.7, 0.12, 0.52, mat('#7d4a22'), { at: [0, 0.92, 0] })
      const face = k.group({ at: [0, -0.05, 0.42], rot: [-0.31, 0, 0] })
      k.plate([[-0.42, -0.72], [0.42, -0.72], [0.2, 0.72], [-0.2, 0.72]], 0.06, 0.03, mat(C.bone), { in: face }, 0.015)
      for (let i = 0; i < 5; i++) k.box(0.2 + i * 0.05, 0.025, 0.03, mat(C.black), { at: [0, 0.45 - i * 0.2, 0.03], in: face }, 0.01)
      const arm = k.group({ at: [0, -0.62, 0.1], in: face })
      k.cyl(0.025, 1.6, mat(C.steel, 'metal'), { at: [0, 0.8, 0], in: arm })
      k.box(0.26, 0.2, 0.12, mat(C.blood), { at: [0, 1.12, 0], in: arm }, 0.04)
      arm.rotation.z = -0.3
      return (t) => (arm.rotation.z = -0.3 * Math.cos(t * Math.PI * 6))
    }, dur: 2,
  },
  vinyl: {
    build(k) {
      const g = k.group({ rot: [0, -0.25, 0] })
      k.box(1.7, 1.7, 0.1, mat(C.purple), { at: [-0.22, 0, 0.06], in: g }, 0.04)
      k.plate(BOLT, 0.02, 0.03, mat(C.sulfur), { at: [-0.22, 0, 0.13], scale: 0.62, in: g }, 0.02)
      const disc = k.group({ at: [0.42, 0, -0.06], in: g })
      k.cyl(0.8, 0.05, mat(C.black), { rot: [Math.PI / 2, 0, 0], in: disc }, 0.8, 64)
      for (const r of [0.7, 0.58, 0.46]) k.ring(r, 0.008, mat(C.graphite), { at: [0, 0, 0.026], in: disc })
      k.cyl(0.28, 0.06, mat(C.blood), { rot: [Math.PI / 2, 0, 0], in: disc })
      k.box(0.2, 0.06, 0.02, mat(C.bone), { at: [0, 0.14, 0.035], in: disc }, 0.01)
      k.cyl(0.04, 0.08, mat(C.bone), { rot: [Math.PI / 2, 0, 0], in: disc })
      return (t) => {
        disc.position.x = 0.42 + 0.42 * trip(t, 0.3, 0.72)
        disc.rotation.z = -ease(t) * Math.PI * 4
      }
    }, dur: 1.9, zoom: 0.92,
  },
  tape: {
    build(k) {
      const g = k.group({ rot: [-0.05, -0.2, 0.06] })
      k.box(2.1, 1.35, 0.28, mat(C.sulfur), { in: g }, 0.1)
      k.box(1.8, 0.8, 0.05, mat(C.bone), { at: [0, 0.14, 0.14], in: g }, 0.05)
      k.box(1.8, 0.16, 0.06, mat(C.blood), { at: [0, 0.4, 0.145], in: g }, 0.03)
      k.box(1.2, 0.4, 0.06, mat(C.black), { at: [0, 0.06, 0.15], in: g }, 0.18)
      const reels = [-0.36, 0.36].map((x) => {
        const r = k.group({ at: [x, 0.06, 0.19], in: g })
        k.ring(0.12, 0.035, mat(C.bone), { in: r })
        for (let i = 0; i < 3; i++) k.box(0.26, 0.035, 0.04, mat(C.bone), { rot: [0, 0, (i * Math.PI) / 3], in: r }, 0.01)
        return r
      })
      k.plate([[-0.7, -0.62], [0.7, -0.62], [0.58, -0.34], [-0.58, -0.34]], 0.04, 0.06, mat('#d99c12'), { at: [0, 0, 0.15], in: g }, 0.02)
      return (t) => {
        reels.forEach((r) => (r.rotation.z = ease(t) * Math.PI * 4))
        g.rotation.z = 0.06 + 0.08 * wobble(t, 4)
      }
    }, dur: 1.8, zoom: 0.95,
  },
  neck: {
    build(k) {
      const g = k.group({ rot: [-0.25, 0.1, 0.22] })
      k.box(2.3, 1.15, 0.22, mat(C.wood), { at: [0, 0, -0.1], in: g })
      k.box(2.3, 1.05, 0.1, mat('#3a2219', 'fabric'), { at: [0, 0, 0.05], in: g }, 0.03)
      for (const x of [-0.62, 0, 0.62]) k.cyl(0.032, 1.05, mat(C.steel, 'metal'), { at: [x, 0, 0.11], in: g })
      k.box(0.12, 1.1, 0.16, mat(C.bone), { at: [-1.1, 0, 0.1], in: g }, 0.03)
      for (let i = 0; i < 4; i++) k.cyl(0.014 + i * 0.004, 2.25, mat(C.steel, 'metal'), { at: [0, 0.38 - i * 0.25, 0.17], rot: [0, 0, Math.PI / 2], in: g })
      const dots = ([[0.32, 0.38, C.sulfur], [-0.3, -0.12, C.blood], [0.88, -0.37, C.green]] as const).map(([x, y, c]) =>
        k.cyl(0.17, 0.13, mat(c), { at: [x, y, 0.25], rot: [Math.PI / 2, 0, 0], in: g }))
      return (t) => dots.forEach((d, i) => {
        const u = span(t, i * 0.16, 0.55 + i * 0.16)
        d.position.z = 0.25 + 0.42 * fade(u)
        d.scale.setScalar(1 + 0.2 * fade(u))
      })
    }, dur: 1.5, zoom: 0.92,
  },
  tuner: {
    build(k) {
      const g = k.group({ rot: [-0.12, -0.1, 0] })
      k.box(1.5, 1.95, 0.42, mat(C.green), { in: g }, 0.14)
      k.box(1.22, 0.9, 0.08, mat(C.black), { at: [0, 0.36, 0.2], in: g }, 0.08)
      for (let i = -4; i <= 4; i++) {
        const a = i * 0.24
        k.box(0.035, i === 0 ? 0.16 : 0.1, 0.03, mat(i === 0 ? C.sulfur : C.bone, 'light'), { at: [Math.sin(a) * 0.58, 0.02 + Math.cos(a) * 0.62, 0.25], rot: [0, 0, -a], in: g }, 0.01)
      }
      const needle = k.group({ at: [0, 0.04, 0.27], in: g })
      k.box(0.045, 0.55, 0.03, mat(C.blood, 'light'), { at: [0, 0.27, 0], in: needle }, 0.015)
      k.ball(0.07, mat(C.bone), { in: needle })
      const sw = k.cyl(0.2, 0.2, mat(C.steel, 'metal'), { at: [0, -0.55, 0.26], rot: [Math.PI / 2, 0, 0], in: g })
      k.ring(0.26, 0.04, mat(C.steel, 'metal'), { at: [0, -0.55, 0.21], in: g })
      return (t) => {
        needle.rotation.z = 0.95 * wobble(t, 2.5)
        sw.position.z = 0.26 - 0.1 * fade(span(t, 0, 0.2))
      }
    }, dur: 1.7,
  },
  trophy: {
    build(k) {
      const g = k.group()
      const gold = mat(C.gold, 'metal')
      k.lathe([[0.001, -0.12], [0.2, -0.1], [0.5, 0.1], [0.68, 0.5], [0.72, 0.95], [0.66, 0.97], [0.6, 0.55], [0.42, 0.2], [0.001, 0.08]], gold, { in: g })
      k.lathe([[0.001, -0.62], [0.36, -0.6], [0.3, -0.5], [0.1, -0.38], [0.09, -0.15], [0.16, -0.08], [0.001, -0.08]], gold, { in: g })
      k.box(0.95, 0.36, 0.95, mat(C.black), { at: [0, -0.8, 0], in: g }, 0.06)
      k.box(0.5, 0.16, 0.04, gold, { at: [0, -0.8, 0.48], in: g }, 0.02)
      // Alças em forma de chifre.
      for (const s of [-1, 1]) {
        const pts: [number, number, number][] = [[s * 0.55, 0.28, 0], [s * 0.98, 0.3, 0], [s * 1.12, 0.72, 0], [s * 1.0, 1.12, 0]]
        k.tube(pts, 0.085, mat(C.bone), { in: g })
        k.put(new THREE.ConeGeometry(0.085, 0.24, 20), mat(C.bone), { at: [s * 0.95, 1.22, 0], rot: [0, 0, s * 0.38], in: g })
      }
      const star = k.plate(starPts(5, 0.26, 0.12), 0.02, 0.06, mat(C.blood), { at: [0, 0.5, 0.66], rot: [-0.18, 0, 0], in: g }, 0.025)
      return (t) => {
        g.position.y = 0.34 * hop(t)
        g.rotation.y = 0.35 * wobble(t, 2)
        star.rotation.z = ease(t) * Math.PI * 2 * 0.8
      }
    }, dur: 1.5, zoom: 0.88,
  },
  fire: {
    build(k) {
      const f = flame(k, 1.05, [0, -0.1, -0.1])
      return (t) => {
        const b = fade(t)
        f.scale.set(1 - 0.08 * wave(t, 4) * b, 1 + 0.16 * wave(t, 4) * b + 0.06 * b, 1)
        f.rotation.z = 0.12 * wave(t, 3) * b
      }
    }, dur: 1.4,
  },
  ticket: {
    build(k) {
      const g = k.group({ rot: [0.05, -0.25, 0.22] })
      const body = (x0: number, x1: number) => {
        const s = new THREE.Shape()
        s.moveTo(x0, -0.56)
        s.lineTo(x1, -0.56)
        if (x1 > 0.9) {
          s.lineTo(x1, -0.18)
          s.absarc(x1, 0, 0.18, -Math.PI / 2, Math.PI / 2, true)
        }
        s.lineTo(x1, 0.56)
        s.lineTo(x0, 0.56)
        if (x0 < -0.9) {
          s.lineTo(x0, 0.18)
          s.absarc(x0, 0, 0.18, Math.PI / 2, -Math.PI / 2, true)
        }
        s.closePath()
        return s
      }
      k.shape(body(-1.15, 0.42), 0.1, mat(C.pink), { in: g }, 0.03)
      const stub = k.group({ at: [0.5, 0, 0], in: g })
      k.shape(body(0, 0.66).clone(), 0.1, mat(C.pink), { in: stub }, 0.03)
      k.plate(starPts(5, 0.3, 0.14), 0.02, 0.05, mat(C.sulfur), { at: [-0.62, 0, 0.09], in: g }, 0.02)
      for (const [y, w] of [[0.26, 0.6], [0.02, 0.6], [-0.22, 0.4]]) k.box(w, 0.1, 0.04, mat(C.bone), { at: [-0.18 + (w - 0.6) / 2 + 0.22, y, 0.09], in: g, scale: [0.8, 1, 1] }, 0.03)
      for (let i = 0; i < 5; i++) k.box(0.26, 0.06, 0.04, mat(C.black), { at: [0.33, 0.3 - i * 0.15, 0.08], in: stub }, 0.01)
      return (t) => {
        const o = trip(t, 0.3, 0.65)
        stub.position.x = 0.5 + 0.16 * o
        stub.rotation.z = -0.35 * o
        g.position.y = 0.1 * fade(t)
      }
    }, dur: 1.5, zoom: 0.95,
  },
  microphone: {
    build(k) {
      const g = k.group({ rot: [0.1, -0.3, -0.55] })
      k.cyl(0.24, 1.25, mat(C.black), { at: [0, -0.5, 0], in: g }, 0.34)
      k.ring(0.36, 0.07, mat(C.sulfur, 'metal'), { at: [0, 0.16, 0], rot: [Math.PI / 2, 0, 0], in: g })
      const ball = k.group({ at: [0, 0.56, 0], in: g })
      k.ball(0.48, mat(C.steel, 'metal'), { in: ball })
      for (let i = 0; i < 6; i++) k.ring(0.485, 0.014, mat('#8c93a5', 'metal'), { rot: [0, (i * Math.PI) / 6, 0], in: ball })
      for (const y of [-0.24, 0, 0.24]) k.ring(Math.sqrt(0.485 ** 2 - y * y), 0.014, mat('#8c93a5', 'metal'), { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], in: ball })
      k.box(0.12, 0.26, 0.08, mat(C.blood), { at: [0, -0.3, 0.3], in: g }, 0.03)
      return (t) => {
        g.rotation.z = -0.55 + 0.32 * wobble(t, 2.5)
        ball.scale.setScalar(1 + 0.1 * Math.abs(wave(t, 2)) * (1 - t))
      }
    }, dur: 1.5,
  },
  padlock: {
    build(k) {
      const sh = k.group({ at: [0, 0.18, 0] })
      k.ring(0.46, 0.13, mat(C.steel, 'metal'), { at: [0, 0.28, 0], in: sh }, Math.PI)
      for (const x of [-0.46, 0.46]) k.cyl(0.13, 0.4, mat(C.steel, 'metal'), { at: [x, 0.1, 0], in: sh })
      const b = k.group({ at: [0, -0.4, 0] })
      k.box(1.5, 1.15, 0.62, mat(C.gold), { in: b }, 0.18)
      k.cyl(0.17, 0.06, mat(C.black), { at: [0, 0.1, 0.31], rot: [Math.PI / 2, 0, 0], in: b })
      k.box(0.13, 0.34, 0.06, mat(C.black), { at: [0, -0.12, 0.31], in: b }, 0.03)
      return (t) => {
        k.root.rotation.z = 0.16 * wobble(t, 4)
        sh.position.y = 0.18 + 0.08 * Math.abs(wobble(t, 3))
      }
    }, dur: 1.1,
  },
  skull: {
    build(k) {
      const bone = mat(C.bone)
      const g = k.group({ rot: [0.08, -0.2, 0] })
      k.ball(0.86, bone, { at: [0, 0.28, 0], scale: [1, 0.92, 0.96], in: g })
      k.box(1.08, 0.5, 0.95, bone, { at: [0, -0.32, 0.14], in: g }, 0.2)
      for (const x of [-0.34, 0.34]) {
        k.ball(0.25, mat(C.black), { at: [x, 0.14, 0.68], scale: [1, 1.05, 0.5], in: g })
        k.ball(0.22, bone, { at: [x * 1.75, -0.12, 0.42], in: g })
      }
      const eyes = [-0.34, 0.34].map((x) => k.ball(0.075, mat(C.blood, 'light'), { at: [x, 0.14, 0.8], in: g }))
      k.plate([[-0.1, -0.1], [0.1, -0.1], [0, 0.13]], 0.03, 0.06, mat(C.black), { at: [0, -0.2, 0.68], in: g }, 0.02)
      for (let i = 0; i < 4; i++) k.box(0.16, 0.22, 0.12, mat('#fffaf0'), { at: [-0.27 + i * 0.18, -0.58, 0.56], in: g }, 0.04)
      const jaw = k.group({ at: [0, -0.6, -0.2], in: g })
      k.box(0.88, 0.28, 0.85, bone, { at: [0, -0.24, 0.38], in: jaw }, 0.13)
      for (let i = 0; i < 4; i++) k.box(0.15, 0.16, 0.1, mat('#fffaf0'), { at: [-0.255 + i * 0.17, -0.1, 0.72], in: jaw }, 0.035)
      return (t) => {
        jaw.rotation.x = 0.4 * Math.abs(wave(t, 1.5)) * fade(t)
        g.rotation.z = 0.12 * wobble(t, 3)
        eyes.forEach((e) => e.scale.setScalar(1 + 0.7 * fade(t)))
      }
    }, dur: 1.4,
  },
  bolt: {
    build(k) {
      const g = k.group({ rot: [0, -0.35, -0.08] })
      k.plate(BOLT, 0.06, 0.34, mat(C.sulfur), { in: g }, 0.08)
      return (t) => {
        g.position.x = 0.12 * wobble(t, 9)
        g.scale.setScalar(1 + 0.18 * fade(span(t, 0, 0.4)))
        g.rotation.y = -0.35 + 0.5 * wobble(t, 2)
      }
    }, dur: 1,
  },
  drums: {
    build(k) {
      const d = k.group({ at: [0, -0.35, 0], rot: [0.1, 0, 0] })
      k.cyl(0.98, 0.72, mat(C.blood), { in: d }, 0.98, 56)
      for (const y of [-0.36, 0.36]) k.ring(0.99, 0.06, mat(C.steel, 'metal'), { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], in: d })
      const skin = k.cyl(0.94, 0.05, mat(C.bone), { at: [0, 0.36, 0], in: d }, 0.94, 56)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2
        k.pill(0.045, 0.32, mat(C.steel, 'metal'), { at: [Math.sin(a) * 1.02, 0, Math.cos(a) * 1.02], in: d })
      }
      const sticks = [-1, 1].map((s) => {
        const g = k.group({ at: [s * 1.15, 0.62, 0.55], rot: [0, s * 0.5, s * -0.32] })
        k.cyl(0.055, 1.35, mat(C.wood), { at: [-s * 0.6, 0, 0], rot: [0, 0, Math.PI / 2], in: g })
        k.ball(0.09, mat(C.wood), { at: [-s * 1.28, 0, 0], in: g })
        return g
      })
      return (t) => {
        const a = Math.max(0, wave(t, 3)) * fade(t)
        const b = Math.max(0, -wave(t, 3)) * fade(t)
        sticks[0].rotation.z = 0.32 + 0.5 * a
        sticks[1].rotation.z = -0.32 - 0.5 * b
        skin.position.y = 0.36 + 0.02 * wave(t, 6) * fade(t)
      }
    }, dur: 1.4, zoom: 0.88,
  },
  headphones: {
    build(k) {
      const g = k.group({ rot: [0, -0.4, 0] })
      k.ring(0.82, 0.1, mat(C.black), { at: [0, 0.05, 0], in: g }, Math.PI)
      k.ring(0.82, 0.13, mat(C.purple), { at: [0, 0.05, 0], rot: [0, 0, Math.PI * 0.28], in: g }, Math.PI * 0.44)
      const cups = [-1, 1].map((s) => {
        const c = k.group({ at: [s * 0.8, -0.25, 0], in: g })
        k.cyl(0.46, 0.3, mat(C.purple), { rot: [0, 0, Math.PI / 2], in: c })
        k.ring(0.36, 0.14, mat(C.black, 'fabric'), { at: [-s * 0.2, 0, 0], rot: [0, Math.PI / 2, 0], in: c })
        k.cyl(0.22, 0.06, mat(C.sulfur), { at: [s * 0.17, 0, 0], rot: [0, 0, Math.PI / 2], in: c })
        return c
      })
      return (t) => {
        cups.forEach((c) => c.scale.setScalar(1 + 0.15 * Math.abs(wave(t, 2)) * (1 - t)))
        g.rotation.z = 0.14 * wobble(t, 2)
      }
    }, dur: 1.4,
  },
  pedal: {
    build(k) {
      const g = k.group({ rot: [-0.15, -0.3, 0] })
      k.box(1.3, 1.9, 0.5, mat(C.orange), { in: g }, 0.12)
      const knobs = [-0.38, 0, 0.38].map((x) => {
        const n = k.group({ at: [x, 0.6, 0.3], in: g })
        k.cyl(0.16, 0.2, mat(C.black), { rot: [Math.PI / 2, 0, 0], in: n }, 0.13)
        k.box(0.035, 0.13, 0.03, mat(C.bone), { at: [0, 0.05, 0.11], in: n }, 0.01)
        return n
      })
      k.plate(BOLT, 0.02, 0.04, mat(C.black), { at: [0, 0.08, 0.27], scale: 0.32, in: g }, 0.03)
      const led = k.ball(0.07, mat(C.blood, 'light'), { at: [0.4, 0.12, 0.27], in: g })
      const sw = k.cyl(0.2, 0.22, mat(C.steel, 'metal'), { at: [0, -0.56, 0.32], rot: [Math.PI / 2, 0, 0], in: g })
      k.ring(0.24, 0.05, mat(C.steel, 'metal'), { at: [0, -0.56, 0.26], in: g })
      for (const s of [-1, 1]) k.cyl(0.12, 0.2, mat(C.steel, 'metal'), { at: [s * 0.7, 0.2, 0], rot: [0, 0, Math.PI / 2], in: g })
      return (t) => {
        sw.position.z = 0.32 - 0.12 * fade(span(t, 0, 0.25))
        led.scale.setScalar(1 + 0.9 * fade(span(t, 0.12, 1)))
        knobs.forEach((n, i) => (n.rotation.z = (i - 1 || 0.6) * 1.9 * fade(span(t, 0.1, 1))))
        g.position.y = -0.06 * fade(span(t, 0, 0.25))
      }
    }, dur: 1.3,
  },
  guitar: {
    build(k) {
      const g = k.group({ rot: [0.05, -0.3, 0.72] })
      k.plate([[-0.22, 0.02], [-0.98, -1.12], [-0.68, -1.32], [0, -0.68], [0.68, -1.32], [0.98, -1.12], [0.22, 0.02]], [0.06, 0.12, 0.14, 0.2, 0.14, 0.12, 0.06], 0.2, mat(C.blood), { in: g }, 0.06)
      k.box(0.24, 1.5, 0.12, mat('#4a2f22'), { at: [0, 0.6, 0.12], in: g }, 0.03)
      for (let i = 0; i < 6; i++) k.box(0.23, 0.02, 0.03, mat(C.steel, 'metal'), { at: [0, 0.15 + i * 0.21, 0.185], in: g }, 0.008)
      k.plate([[-0.13, 0], [-0.24, 0.42], [0.1, 0.62], [0.16, 0]], 0.04, 0.1, mat(C.blood), { at: [0, 1.34, 0.1], in: g }, 0.03)
      for (let i = 0; i < 3; i++) k.ball(0.055, mat(C.steel, 'metal'), { at: [-0.25 + i * -0.02, 1.46 + i * 0.12, 0.1], in: g })
      for (const y of [-0.15, -0.38]) k.box(0.36, 0.13, 0.08, mat(C.black), { at: [0, y, 0.18], in: g }, 0.03)
      k.box(0.36, 0.07, 0.1, mat(C.steel, 'metal'), { at: [0, -0.55, 0.18], in: g }, 0.02)
      const strings = [-0.06, 0, 0.06].map((x) => k.cyl(0.009, 1.92, mat(C.bone, 'metal'), { at: [x, 0.4, 0.23], in: g }, 0.009, 6))
      return (t) => {
        g.rotation.z = 0.72 + 0.22 * wobble(t, 2)
        g.position.y = 0.16 * hop(t)
        strings.forEach((s, i) => (s.position.x = (i - 1) * 0.06 + 0.02 * wobble(t, 14 + i)))
      }
    }, dur: 1.5, zoom: 0.82,
  },
  horns: {
    build(k) {
      const g = k.group({ at: [0, -0.15, 0], rot: [0, -0.3, 0] })
      const skin = mat(C.sulfur)
      k.box(1.12, 1.0, 0.5, skin, { at: [0, -0.25, 0], in: g }, 0.22)
      k.cyl(0.4, 0.42, mat(C.black), { at: [0, -0.92, 0], in: g })
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.26
        k.put(new THREE.ConeGeometry(0.07, 0.18, 14), mat(C.steel, 'metal'), { at: [Math.sin(a) * 0.45, -0.92, Math.cos(a) * 0.45], rot: [Math.PI / 2, 0, -a], in: g }).rotation.set(Math.PI / 2, 0, -a, 'YXZ')
      }
      const horns = [k.group({ at: [-0.42, 0.12, 0], in: g }), k.group({ at: [0.42, 0.12, 0], in: g })]
      k.pill(0.15, 0.72, skin, { at: [0, 0.4, 0], in: horns[0] })
      k.pill(0.135, 0.56, skin, { at: [0, 0.32, 0], in: horns[1] })
      horns[0].rotation.z = 0.08
      horns[1].rotation.z = -0.12
      for (const x of [-0.14, 0.15]) k.pill(0.15, 0.24, skin, { at: [x, 0.05, 0.24], in: g })
      k.pill(0.14, 0.44, skin, { at: [0.0, -0.18, 0.42], rot: [0, 0, 1.25], in: g })
      return (t) => {
        g.rotation.x = 0.4 * Math.abs(wave(t, 1.5)) * (1 - t * 0.6)
        horns.forEach((h, i) => (h.scale.y = 1 + 0.1 * wobble(span(t, i * 0.05, 1), 3)))
      }
    }, dur: 1.4,
  },
  cable: {
    build(k) {
      const plug = k.group({ at: [0.1, 0.1, 0], rot: [0, -0.25, 0.5] })
      k.cyl(0.1, 0.62, mat(C.gold, 'metal'), { at: [0, 0.62, 0], in: plug })
      k.ring(0.1, 0.025, mat(C.black), { at: [0, 0.78, 0], rot: [Math.PI / 2, 0, 0], in: plug })
      k.lathe([[0.1, 0.92], [0.13, 0.98], [0.07, 1.04], [0.09, 1.12], [0.001, 1.2]], mat(C.gold, 'metal'), { in: plug })
      k.cyl(0.24, 0.62, mat(C.steel, 'metal'), { at: [0, 0.02, 0], in: plug })
      k.ring(0.24, 0.04, mat(C.black), { at: [0, 0.2, 0], rot: [Math.PI / 2, 0, 0], in: plug })
      k.cyl(0.13, 0.3, mat(C.black), { at: [0, -0.4, 0], in: plug }, 0.2)
      const cable = k.tube([[0.33, -0.36, 0], [0.55, -0.85, 0], [0.1, -1.05, 0.25], [-0.55, -0.85, 0.3], [-0.75, -0.35, 0], [-0.4, 0.0, -0.3], [0.0, -0.35, -0.3], [-0.35, -0.95, -0.1], [-1.1, -0.95, 0.1]], 0.085, mat(C.green), {})
      return (t) => {
        const p = 0.22 * Math.max(0, wave(t, 1)) - 0.1 * Math.max(0, -wave(t, 1))
        plug.position.set(0.1 - 0.5 * p, 0.1 + 0.9 * p, 0)
        cable.scale.y = 1 + 0.15 * p
      }
    }, dur: 1.2, zoom: 0.9,
  },
  van: {
    build(k) {
      const v = k.group()
      k.box(2.1, 0.68, 1.05, mat(C.green), { at: [0, -0.3, 0], in: v }, 0.14)
      k.box(1.75, 0.68, 0.98, mat(C.bone), { at: [-0.14, 0.24, 0], in: v }, 0.2)
      for (const x of [-0.62, -0.08]) k.box(0.44, 0.34, 1.02, mat('#33405f'), { at: [x, 0.28, 0], in: v }, 0.05)
      k.box(0.36, 0.38, 1.02, mat('#33405f'), { at: [0.46, 0.27, 0], in: v }, 0.05)
      k.box(0.12, 0.36, 0.78, mat('#33405f'), { at: [0.71, 0.24, 0], rot: [0, 0, 0.12], in: v }, 0.04)
      k.box(2.18, 0.12, 1.1, mat(C.steel, 'metal'), { at: [0, -0.6, 0], in: v }, 0.05)
      for (const z of [-0.32, 0.32]) k.cyl(0.11, 0.06, mat(C.sulfur, 'light'), { at: [1.05, -0.28, z], rot: [0, 0, Math.PI / 2], in: v })
      k.plate(BOLT, 0.02, 0.03, mat(C.blood), { at: [-0.05, -0.28, 0.54], rot: [0, 0, -1.1], scale: 0.34, in: v }, 0.04)
      ampBox(k, 0.5, 0.26, 0.6, [-0.5, 0.7, 0], v)
      k.box(0.6, 0.18, 0.4, mat(C.wood), { at: [0.12, 0.66, 0], in: v }, 0.05)
      const wheels = [[-0.62, 0.5], [0.62, 0.5], [-0.62, -0.5], [0.62, -0.5]].map(([x, z]) => {
        const w = k.group({ at: [x, -0.68, z] })
        k.cyl(0.28, 0.2, mat(C.black), { rot: [Math.PI / 2, 0, 0], in: w })
        k.cyl(0.14, 0.22, mat(C.steel, 'metal'), { rot: [Math.PI / 2, 0, 0], in: w }, 0.14, 6)
        return w
      })
      return (t) => {
        v.position.y = 0.09 * Math.abs(wobble(t, 4))
        v.rotation.z = 0.05 * wobble(t, 3)
        k.root.position.x = 0.25 * wave(t) * (1 - t)
        wheels.forEach((w) => (w.rotation.z = -ease(t) * Math.PI * 4))
      }
    }, dur: 1.6, zoom: 0.92,
  },
  star: {
    build(k) {
      const g = k.group({ rot: [0, -0.3, 0.1] })
      k.plate(starPts(5, 1.08, 0.52), 0.12, 0.28, mat(C.sulfur), { in: g }, 0.1)
      return (t) => {
        g.rotation.y = -0.3 + ease(t) * Math.PI * 2
        g.scale.setScalar(1 + 0.15 * fade(t))
      }
    }, dur: 1.3,
  },
  spider: {
    build(k) {
      const g = k.group({ at: [0, -0.12, 0] })
      k.cyl(0.012, 1.4, mat(C.bone), { at: [0, 1.15, -0.25], in: g }, 0.012, 6)
      k.ball(0.55, mat(C.purple), { at: [0, 0.12, -0.25], scale: [1, 0.95, 1.05], in: g })
      k.ball(0.36, mat(C.purple), { at: [0, -0.06, 0.42], in: g })
      for (const x of [-0.13, 0.13]) {
        k.ball(0.115, mat(C.bone), { at: [x, 0.04, 0.72], in: g })
        k.ball(0.055, mat(C.black), { at: [x * 1.05, 0.05, 0.82], in: g })
      }
      const cols = [C.sulfur, C.blood, '#c4a6ff', C.green]
      const legs = [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => {
        const l = k.group({ at: [s * 0.3, -0.02, 0.42 - i * 0.24], rot: [0, s * (0.65 - i * 0.43), 0], in: g })
        k.tube([[0, 0, 0], [s * 0.38, 0.4, 0], [s * 0.72, 0.18, 0], [s * 0.9, -0.55, 0]], 0.062, mat(cols[i]), { in: l })
        return l
      }))
      return (t) => {
        g.position.y = -0.12 - 0.22 * wave(t) * (1 - t)
        legs.forEach((l, i) => (l.rotation.z = 0.24 * wave(t * 3 + (i % 4) * 0.2) * fade(t)))
      }
    }, dur: 1.6, zoom: 0.88,
  },
  hourglass: {
    build(k) {
      const g = k.group()
      for (const y of [-0.98, 0.98]) k.cyl(0.72, 0.18, mat(C.blood), { at: [0, y, 0], in: g })
      k.lathe([[0.55, -0.88], [0.56, -0.5], [0.12, -0.04], [0.12, 0.04], [0.56, 0.5], [0.55, 0.88]], mat('#cfe4ff', 'glass'), { in: g })
      const top = k.lathe([[0.001, 0.02], [0.08, 0.06], [0.42, 0.42], [0.001, 0.46]], mat(C.sulfur), { in: g })
      const low = k.lathe([[0.001, -0.3], [0.2, -0.5], [0.48, -0.78], [0.5, -0.88], [0.001, -0.88]], mat(C.sulfur), { in: g })
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5
        k.cyl(0.055, 1.85, mat(C.gold, 'metal'), { at: [Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62], in: g })
      }
      return (t) => {
        g.rotation.z = ease(span(t, 0, 0.6)) * Math.PI
        if (t >= 1) g.rotation.z = 0
        const swap = t > 0 && t < 1 ? Math.abs(Math.sin(t * Math.PI)) : 0
        top.scale.setScalar(1 - 0.25 * swap)
        low.scale.set(1 - 0.1 * swap, 1, 1 - 0.1 * swap)
      }
    }, dur: 1.5,
  },
  vest: {
    build(k) {
      const g = k.group({ rot: [0.02, -0.28, 0] })
      const j = mat(C.jeans, 'fabric')
      const half: P[] = [[0.04, -1], [0.92, -1], [0.86, -0.1], [0.72, 0.2], [0.82, 0.72], [0.36, 1.0], [0.04, 0.35]]
      const sides = [1, -1].map((s) => {
        const h = k.group({ at: [s * 0.86, 0, 0.12], in: g })
        k.plate(half.map(([x, y]): P => [s * (x - 0.86), y]), [0.03, 0.1, 0.2, 0.2, 0.1, 0.08, 0.05], 0.16, j, { in: h }, 0.06)
        return h
      })
      k.plate([[-0.86, -0.98], [0.86, -0.98], [0.8, 0.7], [0.3, 0.92], [-0.3, 0.92], [-0.8, 0.7]], 0.12, 0.1, mat('#36436a', 'fabric'), { at: [0, 0, -0.16], in: g })
      const patch = (geo: (o: THREE.Object3D) => void, side: number, x: number, y: number) => {
        const p = k.group({ at: [x, y, 0.16], in: sides[side] })
        geo(p)
      }
      patch((p) => k.cyl(0.21, 0.06, mat(C.sulfur), { rot: [Math.PI / 2, 0, 0], in: p }), 0, -0.36, 0.25)
      patch((p) => k.plate(starPts(5, 0.24, 0.11), 0.02, 0.05, mat(C.bone), { in: p }, 0.02), 1, 0.36, -0.55)
      patch((p) => k.plate(BOLT, 0.02, 0.05, mat(C.blood), { scale: 0.27, in: p }, 0.05), 1, 0.38, 0.22)
      patch((p) => k.box(0.44, 0.3, 0.06, mat(C.green), { in: p }, 0.05), 0, -0.38, -0.58)
      for (let i = 0; i < 3; i++) k.ball(0.05, mat(C.steel, 'metal'), { at: [-0.74, 0.1 - i * 0.36, 0.14], in: sides[0] })
      return (t) => {
        const o = trip(t, 0.35, 0.65)
        sides[0].rotation.y = 0.55 * o
        sides[1].rotation.y = -0.55 * o
        g.rotation.z = 0.08 * wobble(t, 2)
      }
    }, dur: 1.6,
  },
  piano: {
    build(k) {
      const g = k.group({ rot: [0.62, -0.12, 0] })
      k.box(2.25, 0.34, 1.5, mat(C.blood), { at: [0, -0.2, -0.1], in: g }, 0.1)
      k.box(2.25, 0.5, 0.4, mat(C.black), { at: [0, 0.05, -0.75], in: g }, 0.1)
      const white = Array.from({ length: 7 }, (_, i) => k.box(0.275, 0.16, 1.08, mat(C.bone), { at: [-0.87 + i * 0.29, 0.06, 0.02], in: g }, 0.035))
      const black = [0, 1, 3, 4, 5].map((i) => k.box(0.17, 0.18, 0.62, mat(C.black), { at: [-0.725 + i * 0.29, 0.2, -0.2], in: g }, 0.035))
      return (t) => {
        white.forEach((w, i) => (w.position.y = 0.06 - 0.09 * fade(span(t, i * 0.09, 0.3 + i * 0.09))))
        black.forEach((w, i) => (w.position.y = 0.2 - 0.06 * fade(span(t, 0.1 + i * 0.12, 0.35 + i * 0.12))))
      }
    }, dur: 1.5, zoom: 0.95,
  },
  clock: {
    build(k) {
      const g = k.group({ rot: [0, -0.2, 0] })
      k.cyl(1.05, 0.24, mat(C.purple), { rot: [Math.PI / 2, 0, 0], in: g }, 1.05, 56)
      k.cyl(0.88, 0.05, mat(C.bone), { at: [0, 0, 0.12], rot: [Math.PI / 2, 0, 0], in: g }, 0.88, 56)
      const cols = [C.blood, C.black, C.sulfur]
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        k.ball(i % 4 === 0 ? 0.115 : 0.06, mat(i % 4 === 0 ? cols[i / 4] : C.graphite), { at: [Math.sin(a) * 0.7, Math.cos(a) * 0.7, 0.17], in: g })
      }
      const hand = k.group({ at: [0, 0, 0.2], in: g })
      k.box(0.08, 0.62, 0.05, mat(C.blood), { at: [0, 0.27, 0], in: hand }, 0.02)
      k.cyl(0.1, 0.08, mat(C.black), { rot: [Math.PI / 2, 0, 0], in: hand })
      return (t) => (hand.rotation.z = -Math.floor(ease(t) * 12.001) * (Math.PI / 6))
    }, dur: 1.9, zoom: 0.95,
  },
  tuningFork: {
    build(k) {
      const g = k.group({ at: [0, -0.1, 0], rot: [0, -0.3, 0.22] })
      const steel = mat(C.steel, 'metal')
      const arms = [-1, 1].map((s) => {
        const a = k.group({ at: [s * 0.32, -0.1, 0], in: g })
        k.box(0.17, 1.25, 0.2, steel, { at: [0, 0.6, 0], in: a }, 0.05)
        return a
      })
      k.ring(0.32, 0.095, steel, { at: [0, -0.1, 0], rot: [0, 0, Math.PI], in: g }, Math.PI)
      k.cyl(0.085, 0.62, steel, { at: [0, -0.7, 0], in: g })
      k.ball(0.16, mat(C.blood), { at: [0, -1.02, 0], in: g })
      return (t) => {
        const w = 0.05 * wobble(t, 12)
        arms[0].rotation.z = w
        arms[1].rotation.z = -w
        g.scale.setScalar(1 + 0.05 * fade(span(t, 0, 0.3)))
      }
    }, dur: 1.4,
  },
  rust: {
    build(k) {
      const g = k.group({ rot: [0, -0.35, 0] })
      const r = mat(C.rust, 'fabric')
      const pts: P[] = Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2
        return ([[-0.17, 0.78], [-0.1, 1.05], [0.1, 1.05], [0.17, 0.78]] as P[]).map(([d, rr]): P => [Math.cos(a + d * 1.15) * rr, Math.sin(a + d * 1.15) * rr])
      }).flat()
      const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))
      s.holes.push(new THREE.Path().absarc(0, 0, 0.34, 0, Math.PI * 2, true))
      k.shape(s, 0.36, r, { in: g }, 0.05)
      for (const [x, y, q] of [[0.5, 0.28, 0.13], [-0.42, 0.42, 0.1], [-0.3, -0.52, 0.15], [0.42, -0.44, 0.09]]) k.cyl(q, 0.03, mat('#e08a45', 'fabric'), { at: [x, y, 0.235], rot: [Math.PI / 2, 0, 0], in: g })
      return (t) => (g.rotation.z = (Math.floor(t * 4) + ease(Math.min(1, (t * 4) % 1 * 1.6))) * ((Math.PI * 2) / 9) * (t < 1 ? 1 : 0))
    }, dur: 1.6,
  },
}
