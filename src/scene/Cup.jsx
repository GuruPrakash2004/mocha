import { forwardRef, useMemo, useRef, useImperativeHandle } from 'react'
import * as THREE from 'three'
import { M } from '../materials'
import { assets } from '../assets'
import { lathe, tube, CUP_OUTER, CUP_INNER, CUP_HANDLE, SAUCER_OUTER, SAUCER_INNER } from '../geo'
import { makeLiquidMaterial, liquidUniforms } from '../liquid'
import * as L from '../layout'

/** The persistent cup. `api` exposes the liquid mesh + uniforms so Props can drive them from scroll progress. */
export const Cup = forwardRef(function Cup({ api }, ref) {
  const outer = useMemo(() => lathe(CUP_OUTER, 72), [])
  const inner = useMemo(() => lathe(CUP_INNER, 72), [])
  const handle = useMemo(() => tube(CUP_HANDLE, 0.052, 40, 12), [])
  const disc = useMemo(() => new THREE.CircleGeometry(1, 72), [])
  const { mat, uniforms } = useMemo(() => {
    const u = liquidUniforms(assets.latte)
    return { mat: makeLiquidMaterial(0, u), uniforms: u }
  }, [])
  const liquid = useRef()
  useImperativeHandle(api, () => ({ liquid: liquid.current, uniforms }), [uniforms])
  return (
    <group ref={ref}>
      <mesh geometry={outer} material={M.cupOuter} castShadow receiveShadow />
      <mesh geometry={inner} material={M.cupInner} receiveShadow />
      <mesh geometry={handle} material={M.cupOuter} castShadow />
      <mesh ref={liquid} geometry={disc} material={mat} rotation-x={-Math.PI / 2} position={[0, 0.07, 0]} receiveShadow visible={false} />
    </group>
  )
})

/** Saucer + spoon waiting at the hero position from the very first frame. */
export function SaucerSet() {
  const outer = useMemo(() => lathe(SAUCER_OUTER, 72), [])
  const inner = useMemo(() => lathe(SAUCER_INNER, 72), [])
  const bowl = useMemo(() => {
    const g = new THREE.SphereGeometry(0.17, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2)
    g.scale(1, 0.38, 1.45)
    return g
  }, [])
  return (
    <group position={[L.HERO_CUP[0], 0, L.HERO_CUP[2]]}>
      <mesh geometry={outer} material={M.cupOuter} castShadow receiveShadow />
      <mesh geometry={inner} material={M.cupInner} receiveShadow />
      <group position={[0.42, 0.115, 0.52]} rotation-y={0.55}>
        <mesh geometry={bowl} material={M.chrome} rotation-x={Math.PI} position={[0, 0.06, 0]} castShadow />
        <mesh material={M.chrome} position={[0, 0.03, 0.55]} rotation-x={Math.PI / 2 + 0.05} castShadow>
          <cylinderGeometry args={[0.018, 0.03, 0.7, 8]} />
        </mesh>
      </group>
    </group>
  )
}
