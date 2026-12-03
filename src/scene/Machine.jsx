import { forwardRef, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { M } from '../materials'
import { assets } from '../assets'
import { lathe, rbox } from '../geo'
import * as L from '../layout'

/** Group head + shower screen, with the 2nd group as dressing. */
function Group({ x }) {
  const head = useMemo(() => lathe([[0, 0], [0.5, 0], [0.5, 0.05], [0.44, 0.1], [0.44, 0.7], [0.32, 0.78], [0, 0.78]], 40), [])
  return (
    <group position={[x, L.GROUP[1] - 0.03, L.GROUP[2]]}>
      <mesh geometry={head} material={M.chrome} position={[0, 0, 0]} castShadow />
      <mesh position={[0, 0.005, 0]} rotation-x={-Math.PI / 2} material={M.darkMetal}>
        <circleGeometry args={[0.36, 36]} />
      </mesh>
      <mesh position={[0, 0.9, -0.55]} geometry={useMemo(() => rbox(1.15, 1.6, 1.1, 0.12), [])} material={M.steel} castShadow />
      <mesh position={[0.62, 0.55, 0.05]} material={M.black}>
        <boxGeometry args={[0.08, 0.5, 0.08]} />
      </mesh>
    </group>
  )
}

export default function Machine() {
  const [mx, , mz] = L.MACHINE
  const body = useMemo(() => rbox(7.2, 4.3, 5.6, 0.32), [])
  const panel = useMemo(() => rbox(0.22, 3.9, 5.4, 0.08), [])
  const cups = useMemo(() => [-2.4, -1.4, -0.4, 0.6].map((dx) => dx), [])
  const grate = useMemo(() => Array.from({ length: 22 }, (_, i) => i), [])
  const gauge = (
    <>
      <mesh rotation-x={0} position={[0, 0, 0]} material={M.chrome}>
        <torusGeometry args={[0.3, 0.035, 10, 32]} />
      </mesh>
      <mesh position={[0, 0, -0.01]} material={useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.35) }), [])}>
        <circleGeometry args={[0.28, 32]} />
      </mesh>
      <mesh position={[0.05, 0.08, 0.01]} rotation-z={-0.7} material={M.black}>
        <boxGeometry args={[0.02, 0.22, 0.01]} />
      </mesh>
    </>
  )
  return (
    <group>
      {/* body */}
      <mesh geometry={body} material={M.steel} position={[mx, 2.4, mz]} castShadow receiveShadow />
      {/* side walnut panels */}
      {[-3.62, 3.62].map((dx) => (
        <mesh key={dx} position={[mx + dx, 2.1, mz]} geometry={panel} material={M.walnut} castShadow />
      ))}
      {/* front facia + dark band */}
      <mesh position={[mx, 3.32, mz + 2.82]} material={M.black}>
        <boxGeometry args={[6.3, 0.95, 0.06]} />
      </mesh>
      <mesh position={[mx - 2.5, 3.32, mz + 2.88]}>{gauge}</mesh>
      <mesh position={[mx + 2.5, 3.32, mz + 2.88]}>{gauge}</mesh>
      {[-0.9, -0.3, 0.3, 0.9].map((dx) => (
        <mesh key={dx} position={[mx + dx, 3.32, mz + 2.9]} rotation-x={Math.PI / 2} material={M.amber}>
          <cylinderGeometry args={[0.07, 0.07, 0.04, 14]} />
        </mesh>
      ))}
      {/* group-head fascia (lower front) */}
      <mesh position={[mx, 2.55, mz + 2.78]} geometry={useMemo(() => rbox(6.6, 0.55, 0.2, 0.06), [])} material={M.chrome} />
      <Group x={L.GROUP[0]} />
      <Group x={L.GROUP[0] + 3.0} />
      {/* top rail + spare cups */}
      <mesh position={[mx, 4.62, mz]} geometry={useMemo(() => rbox(6.8, 0.2, 5.1, 0.08), [])} material={M.chrome} />
      {cups.map((dx) => (
        <mesh key={dx} position={[mx + dx, 5.05, mz + 0.2]} castShadow material={M.cupInner}>
          <cylinderGeometry args={[0.34, 0.26, 0.55, 20]} />
        </mesh>
      ))}
      {/* drip tray */}
      <mesh position={[mx, 0.12, mz + 3.6]} geometry={useMemo(() => rbox(6.2, 0.24, 2.6, 0.06), [])} material={M.brushed} castShadow receiveShadow />
      {grate.map((i) => (
        <mesh key={i} position={[mx - 2.9 + i * 0.275, 0.26, mz + 3.6]} material={M.brushed} receiveShadow>
          <boxGeometry args={[0.1, 0.06, 2.3]} />
        </mesh>
      ))}
      {/* decorative steam wand + knob */}
      <mesh position={[mx + 3.35, 2.8, mz + 2.6]} material={M.chrome}>
        <cylinderGeometry args={[0.06, 0.06, 2.2, 10]} />
      </mesh>
      <mesh position={[mx + 3.35, 3.65, mz + 2.6]} material={M.black}>
        <sphereGeometry args={[0.2, 14, 10]} />
      </mesh>
    </group>
  )
}

/** Portafilter: origin = basket rim centre, handle toward +z. Coffee bed + dome scale with grind/tamp. */
export const Portafilter = forwardRef(function Portafilter({ bed, dome }, ref) {
  const body = useMemo(
    () => lathe([[0, -0.44], [0.2, -0.44], [0.31, -0.42], [0.34, -0.3], [0.355, -0.04], [0.355, 0.0], [0.3, 0.0], [0.285, -0.04], [0.275, -0.3], [0.22, -0.34], [0, -0.34]], 48),
    [],
  )
  const ear = useMemo(() => rbox(0.14, 0.06, 0.2, 0.025), [])
  const powderMat = useMemo(() => {
    const t = assets.plaster.clone()
    t.repeat.set(3, 3)
    t.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map: t, color: '#8a5530', roughness: 1, metalness: 0 })
  }, [])
  return (
    <group ref={ref}>
      <mesh geometry={body} material={M.chrome} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.385, -0.05, 0]} geometry={ear} material={M.chrome} />
      ))}
      <mesh position={[0, -0.51, 0]} material={M.chrome}>
        <cylinderGeometry args={[0.2, 0.15, 0.1, 22]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.09, -0.6, 0]} material={M.chrome}>
          <cylinderGeometry args={[0.05, 0.035, 0.12, 12]} />
        </mesh>
      ))}
      <mesh position={[0, -0.08, 0.62]} rotation-x={Math.PI / 2} material={M.chrome}>
        <cylinderGeometry args={[0.085, 0.1, 0.62, 14]} />
      </mesh>
      <mesh position={[0, -0.08, 1.5]} rotation-x={Math.PI / 2} material={M.walnut} castShadow>
        <capsuleGeometry args={[0.15, 1.02, 8, 18]} />
      </mesh>
      <mesh position={[0, -0.08, 0.98]} rotation-x={Math.PI / 2} material={M.chrome}>
        <cylinderGeometry args={[0.16, 0.16, 0.05, 20]} />
      </mesh>
      {/* coffee */}
      <mesh ref={bed} position={[0, -0.34, 0]} material={powderMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.268, 0.222, 1, 36, 1]} />
      </mesh>
      <mesh ref={dome} position={[0, -0.34, 0]} material={powderMat} castShadow receiveShadow>
        <sphereGeometry args={[0.268, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    </group>
  )
})

export const Tamper = forwardRef(function Tamper(props, ref) {
  const handle = useMemo(() => lathe([[0, 0.55], [0.1, 0.55], [0.18, 0.62], [0.3, 0.78], [0.38, 0.98], [0.34, 1.14], [0.2, 1.22], [0, 1.24]], 40), [])
  return (
    <group ref={ref}>
      <mesh position={[0, 0.11, 0]} material={M.chrome} castShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.22, 36]} />
      </mesh>
      <mesh position={[0, 0.24, 0]} material={M.brushed}>
        <cylinderGeometry args={[0.2, 0.28, 0.06, 36]} />
      </mesh>
      <mesh position={[0, 0.4, 0]} material={M.chrome}>
        <cylinderGeometry args={[0.07, 0.07, 0.34, 14]} />
      </mesh>
      <mesh geometry={handle} material={M.walnut} castShadow />
    </group>
  )
})
