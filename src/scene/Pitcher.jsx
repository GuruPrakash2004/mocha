import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pitcherGeometry, tube } from '../geo'
import { makeLiquidMaterial, liquidUniforms } from '../liquid'
import { M } from '../materials'

/**
 * Steel pitcher (spout toward +x). `api` = { group, liquid } so Props can place it and set the fill level.
 * mode 1 = steaming milk, 2 = melted chocolate.
 */
export const Pitcher = forwardRef(function Pitcher({ api, mode = 1, scale = 1, material }, ref) {
  const body = useMemo(pitcherGeometry, [])
  const handle = useMemo(() => tube([[-0.43, 0.82, 0], [-0.78, 0.84, 0], [-0.9, 0.5, 0], [-0.56, 0.2, 0], [-0.4, 0.2, 0]], 0.034, 28, 8), [])
  const disc = useMemo(() => new THREE.CircleGeometry(1, 48), [])
  const mat = useMemo(() => makeLiquidMaterial(mode, liquidUniforms(null)), [mode])
  const lvl = useRef()
  const group = useRef()
  useImperativeHandle(api, () => ({ group: group.current, lvl: lvl.current }), [])
  return (
    <group ref={(g) => { group.current = g; if (typeof ref === 'function') ref(g); else if (ref) ref.current = g }} scale={scale}>
      <mesh geometry={body} material={material || M.chrome} castShadow receiveShadow />
      <mesh geometry={handle} material={material || M.chrome} castShadow />
      <group ref={lvl} position={[0, 0.5, 0]} scale={0.43}>
        <mesh geometry={disc} material={mat} rotation-x={-Math.PI / 2} />
      </group>
    </group>
  )
})
