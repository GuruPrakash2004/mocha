import { useMemo } from 'react'
import * as THREE from 'three'
import { M } from '../materials'
import { rbox, lathe } from '../geo'
import { rng } from '../timeline'
import { COUNTER, FLOOR_Y } from '../layout'
import Instances from './Instances'
import { state } from '../state'

const X0 = -34
const X1 = 84
const WALL_Z = -14.6

function useShelves(density = 1) {
  return useMemo(() => {
    const r = rng(77)
    const jars = []
    const fills = []
    const mugs = []
    const bottles = []
    const levels = [3.9, 8.4, 12.9]
    levels.forEach((y, li) => {
      let x = X0 + 2
      while (x < X1 - 2) {
        const k = r()
        const z = WALL_Z + 1.0 + r() * 0.35
        if (k < 0.32 * density + 0.15) {
          const h = 1.3 + r() * 0.9
          const rad = 0.55 + r() * 0.2
          jars.push({ p: [x, y + h / 2, z], r: [0, 0, 0], s: [rad, h, rad] })
          const f = 0.45 + r() * 0.5
          fills.push({ p: [x, y + (h * f) / 2, z], r: [0, 0, 0], s: [rad * 0.88, h * f, rad * 0.88], c: ['#3a2014', '#5a3520', '#c9a46a', '#6b4a2a', '#24150c'][Math.floor(r() * 5)] })
          x += rad * 2 + 0.25
        } else if (k < 0.62) {
          const n = 1 + Math.floor(r() * 3)
          for (let i = 0; i < n; i++) {
            mugs.push({ p: [x, y + 0.35 + i * 0.72, z], r: [0, r() * 6, 0], s: [0.42, 0.7, 0.42], c: ['#e7dccb', '#2d3a40', '#b9573a', '#d6c4a4', '#4a5a52'][Math.floor(r() * 5)] })
          }
          x += 1.1
        } else {
          const h = 1.5 + r() * 1.1
          bottles.push({ p: [x, y + h / 2, z], r: [0, 0, 0], s: [0.3 + r() * 0.1, h, 0.3 + r() * 0.1], c: ['#4a2c14', '#2e3d2a', '#7a4a1e', '#3a2a22'][Math.floor(r() * 4)] })
          x += 0.8
        }
        x += 0.15 + r() * 0.3
      }
    })
    return { jars, fills, mugs, bottles, levels }
  }, [density])
}

export default function Shop({ quality }) {
  const { jars, fills, mugs, bottles, levels } = useShelves(quality === 'low' ? 0.6 : 1)
  const cyl = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 18), [])
  const mugGeo = useMemo(() => new THREE.CylinderGeometry(0.9, 0.7, 1, 16), [])
  const shade = useMemo(() => lathe([[0.08, 0], [0.9, -1.0], [1.0, -1.1], [0.96, -1.12], [0.86, -1.04], [0.06, 0.04]], 40), [])
  const pend = useMemo(() => [-14, -3, 8, 20, 31, 42, 53, 64].map((x) => ({ x })), [])
  const stools = useMemo(() => {
    const out = []
    for (let x = -12; x < 58; x += 5.2) out.push({ p: [x, FLOOR_Y + 4.2, 7.2], r: [0, 0, 0], s: 1 })
    return out
  }, [])
  const slats = useMemo(() => {
    const out = []
    for (let x = COUNTER.x0 + 0.4; x < COUNTER.x1; x += 0.9) out.push({ p: [x, (FLOOR_Y - 1.2) / 2, COUNTER.front - 0.1], s: [0.5, -FLOOR_Y - 1.2, 0.3] })
    return out
  }, [])
  const strips = useMemo(() => levels.map((y) => ({ p: [(X0 + X1) / 2, y - 0.18, WALL_Z + 0.8], s: [X1 - X0, 0.06, 0.1] })), [levels])
  const beams = useMemo(() => [-9, 12, 36, 60].map((x) => ({ p: [x, 26.4, -1], s: [1, 1, 1] })), [])

  return (
    <group>
      {/* floor + ceiling + walls */}
      <mesh rotation-x={-Math.PI / 2} position={[(X0 + X1) / 2, FLOOR_Y, 0]} receiveShadow>
        <planeGeometry args={[X1 - X0, 80]} />
        <primitive object={M.floor} attach="material" />
      </mesh>
      <mesh position={[(X0 + X1) / 2, 30, 0]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[X1 - X0, 80]} />
        <meshBasicMaterial color="#0a0604" />
      </mesh>
      <mesh position={[(X0 + X1) / 2, 10, WALL_Z]} receiveShadow>
        <planeGeometry args={[X1 - X0, 40]} />
        <primitive object={M.plaster} attach="material" />
      </mesh>
      <mesh position={[X0, 10, 0]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[80, 40]} />
        <primitive object={M.plaster} attach="material" />
      </mesh>
      <mesh position={[X1, 10, 0]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[80, 40]} />
        <primitive object={M.plaster} attach="material" />
      </mesh>
      <mesh position={[(X0 + X1) / 2, 10, 38]} rotation-y={Math.PI}>
        <planeGeometry args={[X1 - X0, 40]} />
        <meshBasicMaterial color="#080403" />
      </mesh>

      {/* ceiling beams */}
      <Instances geometry={useMemo(() => new THREE.BoxGeometry(1, 0.9, 80), [])} material={M.darkMetal} items={beams.map((b) => ({ p: [b.p[0], 29.4, 0] }))} />

      {/* counter */}
      <mesh position={[(COUNTER.x0 + COUNTER.x1) / 2, -0.6, (COUNTER.front + COUNTER.back) / 2]} receiveShadow castShadow>
        <boxGeometry args={[COUNTER.x1 - COUNTER.x0, 1.2, COUNTER.front - COUNTER.back]} />
        <primitive object={M.counter} attach="material" />
      </mesh>
      <mesh position={[(COUNTER.x0 + COUNTER.x1) / 2, (FLOOR_Y - 1.2) / 2, COUNTER.front - 0.4]}>
        <boxGeometry args={[COUNTER.x1 - COUNTER.x0, -FLOOR_Y - 1.2, 0.5]} />
        <primitive object={M.leather} attach="material" />
      </mesh>
      <Instances geometry={useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])} material={M.walnut} items={slats} />
      <mesh position={[(COUNTER.x0 + COUNTER.x1) / 2, -1.3, COUNTER.front + 0.12]}>
        <boxGeometry args={[COUNTER.x1 - COUNTER.x0, 0.07, 0.07]} />
        <primitive object={M.amber} attach="material" />
      </mesh>

      {/* back-of-house base + shelves */}
      <mesh position={[(X0 + X1) / 2, FLOOR_Y / 2, WALL_Z + 1.6]} receiveShadow>
        <boxGeometry args={[X1 - X0, -FLOOR_Y, 3.2]} />
        <primitive object={M.walnut} attach="material" />
      </mesh>
      {levels.map((y) => (
        <mesh key={y} position={[(X0 + X1) / 2, y - 0.1, WALL_Z + 0.95]} receiveShadow>
          <boxGeometry args={[X1 - X0, 0.2, 1.7]} />
          <primitive object={M.walnut} attach="material" />
        </mesh>
      ))}
      <Instances geometry={cyl} material={M.glass} items={jars} />
      <Instances geometry={cyl} material={M.bean} items={fills} />
      <Instances geometry={mugGeo} material={useMemo(() => new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8 }), [])} items={mugs} />
      <Instances geometry={cyl} material={useMemo(() => new THREE.MeshPhysicalMaterial({ roughness: 0.15, clearcoat: 1, metalness: 0 }), [])} items={bottles} />
      <Instances geometry={useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])} material={M.amber} items={strips} />
      <mesh position={[16, 19.5, WALL_Z + 0.06]}>
        <planeGeometry args={[18, 4.5]} />
        <primitive object={M.sign} attach="material" />
      </mesh>

      {/* window on the left wall */}
      <group position={[X0 + 0.1, 0, 0]} rotation-y={Math.PI / 2}>
        {[-18, -6, 6, 18].map((z) => (
          <mesh key={z} position={[z, 10.5, 0]}>
            <planeGeometry args={[10.2, 17]} />
            <primitive object={M.window} attach="material" />
          </mesh>
        ))}
        {[-24, -12, 0, 12, 24].map((z) => (
          <mesh key={z} position={[z, 10.5, 0.1]}>
            <boxGeometry args={[0.5, 18, 0.4]} />
            <primitive object={M.black} attach="material" />
          </mesh>
        ))}
        <mesh position={[0, 10.5, 0.1]}>
          <boxGeometry args={[50, 0.4, 0.4]} />
          <primitive object={M.black} attach="material" />
        </mesh>
      </group>

      {/* pendants */}
      {pend.map(({ x }) => (
        <group key={x} position={[x, 18.2, -1.5]}>
          <mesh geometry={shade} material={M.darkMetal} />
          <mesh position={[0, -0.82, 0]} material={M.bulb}>
            <sphereGeometry args={[0.34, 16, 12]} />
          </mesh>
          <mesh position={[0, 6, 0]} material={M.black}>
            <cylinderGeometry args={[0.025, 0.025, 12, 6]} />
          </mesh>
        </group>
      ))}

      {/* stools in front of the counter — depth for the opening shot */}
      <Instances geometry={useMemo(() => new THREE.CylinderGeometry(1.15, 1.0, 0.55, 28), [])} material={M.leather} items={stools.map((s) => ({ ...s, p: [s.p[0], s.p[1] + 0.2, s.p[2]] }))} />
      <Instances geometry={useMemo(() => new THREE.CylinderGeometry(0.09, 0.09, 8.2, 8), [])} material={M.darkMetal} items={stools.map((s) => ({ ...s, p: [s.p[0], FLOOR_Y + 4.1, s.p[2]] }))} />
      <Instances geometry={useMemo(() => new THREE.CylinderGeometry(1.2, 1.2, 0.12, 24), [])} material={M.darkMetal} items={stools.map((s) => ({ ...s, p: [s.p[0], FLOOR_Y + 0.06, s.p[2]] }))} />
    </group>
  )
}
