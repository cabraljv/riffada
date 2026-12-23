import * as THREE from 'three'

export type P = [number, number]

/** Polígono com cantos arredondados. */
export function roundedPolygon(pts: P[], r: number | number[]): THREE.Shape {
  const s = new THREE.Shape()
  const n = pts.length
  pts.forEach((p, i) => {
    const a = pts[(i + n - 1) % n]
    const b = pts[(i + 1) % n]
    const la = Math.hypot(a[0] - p[0], a[1] - p[1])
    const lb = Math.hypot(b[0] - p[0], b[1] - p[1])
    const k = Math.min(Array.isArray(r) ? r[i] : r, la / 2, lb / 2)
    const s0: P = [p[0] + ((a[0] - p[0]) / la) * k, p[1] + ((a[1] - p[1]) / la) * k]
    const s1: P = [p[0] + ((b[0] - p[0]) / lb) * k, p[1] + ((b[1] - p[1]) / lb) * k]
    if (i === 0) s.moveTo(...s0)
    else s.lineTo(...s0)
    s.quadraticCurveTo(p[0], p[1], s1[0], s1[1])
  })
  s.closePath()
  return s
}

export function splineShape(pts: P[], tension = 0.5): THREE.Shape {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'catmullrom', tension)
  return new THREE.Shape(c.getPoints(pts.length * 10).map((v) => new THREE.Vector2(v.x, v.y)))
}

export function extrude(shape: THREE.Shape, depth: number, bevel = 0.04, segments = 3, curveSegments = 16) {
  return new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: segments, curveSegments,
  })
}

/** Solta geometrias, materiais e texturas de uma árvore inteira. */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    o.geometry.dispose()
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose()
      m.dispose()
    }
  })
}
