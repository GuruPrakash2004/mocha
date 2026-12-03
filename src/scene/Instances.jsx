import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'

const o = new THREE.Object3D()
const c = new THREE.Color()

/** items: [{p:[x,y,z], r:[x,y,z], s:[x,y,z]|number, c?:string|number}] */
export default function Instances({ geometry, material, items, castShadow = false, receiveShadow = false, ...rest }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const m = ref.current
    items.forEach((it, i) => {
      o.position.set(...it.p)
      o.rotation.set(...(it.r || [0, 0, 0]))
      const s = it.s ?? 1
      Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      if (it.c !== undefined) m.setColorAt(i, c.set(it.c))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [items])
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} castShadow={castShadow} receiveShadow={receiveShadow} {...rest} />
}
