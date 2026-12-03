import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { M } from '../materials'
import { lathe, rbox, tube } from '../geo'
import { rng } from '../timeline'
import { makeLiquidMaterial, liquidUniforms } from '../liquid'
import * as L from '../layout'
import Instances from './Instances'

/** Chocolate station: copper warmer pot, board of blocks and shards (foreground for the camera pass). */
export function ChocolateStation() {
  const [px, , pz] = L.CHOC_POT
  const pot = useMemo(() => lathe([[0, 0.38], [1.12, 0.38], [1.16, 0.42], [1.2, 1.4], [1.17, 1.42], [1.1, 1.38], [1.08, 0.5], [0, 0.46]], 56), [])
  const warmer = useMemo(() => lathe([[0, 0], [1.4, 0], [1.46, 0.08], [1.4, 0.38], [0, 0.38]], 56), [])
  const surf = useMemo(() => makeLiquidMaterial(2, liquidUniforms(null)), [])
  const handle = useMemo(() => tube([[1.18, 1.25, 0], [1.9, 1.3, 0], [2.05, 1.1, 0]], 0.07, 16, 8), [])
  const shards = useMemo(() => {
    const r = rng(88)
    const out = []
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.28
      const rad = 1.0 + r() * 3.1
      const w = 0.22 + r() * 0.35
      out.push({
        p: [L.CHOC_POT[0] - 0.4 + Math.cos(a) * rad * 1.5, 0.08 + (r() < 0.25 ? 0.12 : 0), 1.3 + Math.sin(a) * rad * 0.62],
        r: [0, r() * 6.28, 0],
        s: [w, 0.1 + r() * 0.1, w * (0.6 + r() * 0.6)],
        c: r() < 0.5 ? '#2b150b' : '#3a1d10',
      })
    }
    return out
  }, [])
  const blocks = useMemo(
    () => [
      { p: [px - 2.6, 0.2, pz + 0.2], r: [0, 0.2, 0], s: [1.5, 0.4, 0.75] },
      { p: [px - 2.55, 0.6, pz + 0.18], r: [0, 0.28, 0], s: [1.4, 0.4, 0.7] },
      { p: [px - 2.5, 1.0, pz + 0.12], r: [0, 0.1, 0], s: [1.3, 0.4, 0.68] },
    ],
    [px, pz],
  )
  const box = useMemo(() => rbox(1, 1, 1, 0.12, 2), [])
  return (
    <group>
      <mesh geometry={warmer} material={M.darkMetal} position={[px, 0, pz]} castShadow receiveShadow />
      <mesh position={[px, 0.37, pz]} rotation-x={-Math.PI / 2} material={M.amber}>
        <ringGeometry args={[1.0, 1.32, 48]} />
      </mesh>
      <mesh geometry={pot} material={M.copper} position={[px, 0, pz]} castShadow receiveShadow />
      <mesh geometry={handle} material={M.darkMetal} position={[px, 0, pz]} castShadow />
      <mesh material={surf} position={[px, 1.18, pz]} rotation-x={-Math.PI / 2} scale={1.08}>
        <circleGeometry args={[1, 48]} />
      </mesh>
      <Instances geometry={box} material={M.chocolate} items={blocks} castShadow receiveShadow />
      <Instances geometry={box} material={M.chocolate} items={shards} castShadow receiveShadow />
      {/* a walnut board under the shards */}
      <mesh geometry={useMemo(() => rbox(8.2, 0.14, 3.4, 0.05), [])} material={M.walnut} position={[px - 0.4, 0.05, 1.4]} receiveShadow />
    </group>
  )
}

/** Stand-alone steam station: steel column, bent wand and a dark drip tray. */
export function SteamStation() {
  const [sx, , sz] = L.STEAM_UNIT
  const wand = useMemo(
    () => tube([[sx - 0.3, 3.2, sz + 0.9], [sx - 0.9, 3.35, sz + 1.5], [sx - 1.55, 3.0, sz + 1.85], [L.STEAM_PITCHER[0] + 0.2, 1.8, L.STEAM_PITCHER[2] - 0.02], [L.STEAM_PITCHER[0] + 0.17, 0.62, L.STEAM_PITCHER[2]]], 0.065, 56, 10),
    [sx, sz],
  )
  return (
    <group>
      <mesh position={[sx, 0.3, sz]} geometry={useMemo(() => rbox(3.0, 0.6, 2.6, 0.2), [])} material={M.darkMetal} castShadow receiveShadow />
      <mesh position={[sx, 2.6, sz - 0.1]} geometry={useMemo(() => rbox(2.0, 4.0, 2.0, 0.34), [])} material={M.steel} castShadow receiveShadow />
      <mesh position={[sx, 4.64, sz - 0.1]} geometry={useMemo(() => rbox(2.2, 0.28, 2.2, 0.1), [])} material={M.chrome} />
      <mesh position={[sx, 3.5, sz + 0.93]} rotation-x={Math.PI / 2} material={M.chrome}>
        <cylinderGeometry args={[0.36, 0.36, 0.14, 28]} />
      </mesh>
      <mesh position={[sx, 3.5, sz + 1.01]} material={useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.35) }), [])}>
        <circleGeometry args={[0.3, 28]} />
      </mesh>
      <mesh position={[sx, 2.4, sz + 0.96]} rotation-x={Math.PI / 2} material={M.black}>
        <cylinderGeometry args={[0.2, 0.2, 0.18, 20]} />
      </mesh>
      <mesh position={[sx - 0.65, 2.4, sz + 0.96]} rotation-x={Math.PI / 2} material={M.amber}>
        <cylinderGeometry args={[0.07, 0.07, 0.05, 12]} />
      </mesh>
      <mesh geometry={wand} material={M.chrome} castShadow />
      {/* drip tray under the pitcher */}
      <mesh position={[L.STEAM_PITCHER[0], 0.05, L.STEAM_PITCHER[2]]} geometry={useMemo(() => rbox(1.9, 0.12, 1.9, 0.05), [])} material={M.darkMetal} receiveShadow />
    </group>
  )
}
