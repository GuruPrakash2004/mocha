import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
const { smoothstep } = THREE.MathUtils

export const lathe = (pts, seg = 64) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg)
export const rbox = (w, h, d, r = 0.08, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))
export const tube = (pts, radius, seg = 48, rad = 10) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, radius, rad, false)

/** Coffee bean: ovoid, flat grooved face. 0.115 units ≈ 11.5 mm long. */
export function beanGeometry(len = 0.115) {
  const g = new THREE.SphereGeometry(0.5, 26, 18)
  const pos = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    let x = v.x
    let y = v.y * 0.62
    const z = v.z * 0.74
    if (y > 0) y *= 0.55 // flatter grooved face
    if (y > 0) {
      const cz = 0.05 * Math.sin(x * 7.0)
      const groove = Math.exp(-Math.pow(z - cz, 2) / (2 * 0.04 * 0.04)) * 0.085 * (1 - Math.pow(Math.min(1, Math.abs(x) * 2), 4))
      y -= groove * smoothstep(y, 0.0, 0.12)
    }
    pos.setXYZ(i, x * len, y * len, z * len)
  }
  g.computeVertexNormals()
  return g
}

/** Steel milk pitcher with a pulled spout toward +x. Base centred at origin, height ≈ 0.95. */
export function pitcherGeometry() {
  const pts = [
    [0, 0], [0.3, 0], [0.335, 0.03], [0.4, 0.22], [0.45, 0.6], [0.47, 0.9], [0.475, 0.935], [0.46, 0.942],
    [0.452, 0.9], [0.43, 0.6], [0.385, 0.12], [0.3, 0.06], [0, 0.055],
  ]
  let g = lathe(pts, 72)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i)
    let y = pos.getY(i)
    let z = pos.getZ(i)
    const a = Math.atan2(z, x)
    const f = Math.exp(-(a * a) / (2 * 0.3 * 0.3))
    const t = smoothstep(y, 0.5, 0.94)
    x += f * t * 0.36
    z *= 1 - 0.55 * f * t
    y += f * t * 0.05
    pos.setXYZ(i, x, y, z)
  }
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  g = mergeVertices(g, 1e-4)
  g.computeVertexNormals()
  return g
}
export const PITCHER_SPOUT = [0.83, 0.97, 0]
export const PITCHER_R = 0.43 // inner radius at mid height

/** Cup profile (r, y): outer goes up, inner comes back down. */
export const CUP_OUTER = [
  [0, 0], [0.2, 0], [0.26, 0.0], [0.3, 0.02], [0.33, 0.12], [0.44, 0.45], [0.492, 0.7], [0.5, 0.74], [0.495, 0.757], [0.478, 0.762],
]
export const CUP_INNER = [
  [0.478, 0.762], [0.468, 0.745], [0.46, 0.65], [0.4, 0.35], [0.31, 0.12], [0.26, 0.07], [0, 0.06],
]
export function cupInnerRadius(y) {
  const P = CUP_INNER
  for (let i = 0; i < P.length - 1; i++) {
    const [r0, y0] = P[i]
    const [r1, y1] = P[i + 1]
    if (y <= y0 && y >= y1) return r1 + ((r0 - r1) * (y - y1)) / (y0 - y1)
  }
  return 0.26
}
export const CUP_HANDLE = [
  [0.45, 0.62, 0], [0.62, 0.67, 0], [0.8, 0.58, 0], [0.85, 0.4, 0], [0.74, 0.22, 0], [0.42, 0.16, 0],
]
export const SAUCER_OUTER = [[0, 0], [0.5, 0], [0.78, 0.04], [0.86, 0.1], [0.866, 0.118], [0.85, 0.122]]
export const SAUCER_INNER = [[0.85, 0.122], [0.82, 0.105], [0.5, 0.08], [0.3, 0.098], [0, 0.098]]
