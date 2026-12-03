import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { M } from '../materials'
import { beanGeometry } from '../geo'
import { rng, seg, win, clamp } from '../timeline'
import { state } from '../state'
import { GT } from '../liquid'
import * as L from '../layout'

const o = new THREE.Object3D()
const col = new THREE.Color()
const TINTS = ['#3c2113', '#4b2a17', '#5a3320', '#2f190d', '#6a4026', '#3a1f10']
const FALL_A = 0.075
const FALL_B = 0.17

/** Beans on the counter. 45% already lie there, 55% rain down while the camera drops into macro. */
export function BeanPile({ count = 420 }) {
  const ref = useRef()
  const geo = useMemo(() => beanGeometry(), [])
  const data = useMemo(() => {
    const r = rng(2024)
    const out = []
    const [cx, , cz] = L.BEANS
    for (let i = 0; i < count; i++) {
      const outlier = i > count * 0.72
      let x
      let z
      if (outlier) {
        x = cx + (r() - 0.5) * 9
        z = cz + (r() - 0.5) * 4.2
      } else {
        const a = r() * Math.PI * 2
        const rad = Math.abs((r() + r() + r() - 1.5)) * 1.9
        x = cx + Math.cos(a) * rad * 1.25
        z = cz + Math.sin(a) * rad
      }
      const rr = Math.hypot((x - cx) / 1.25, z - cz)
      const layers = Math.max(0, Math.floor((1 - Math.min(1, rr / 2.4)) * 4 * r()))
      const flip = r() < 0.4 ? Math.PI : 0
      out.push({
        x, z,
        y: 0.045 + layers * 0.062,
        ry: r() * Math.PI * 2,
        rz: (r() - 0.5) * 0.7,
        rx: flip + (r() - 0.5) * 0.7,
        st: r() * 0.62,
        du: 0.22 + r() * 0.2,
        stat: r() < 0.45,
        sp: [(r() - 0.5) * 9, (r() - 0.5) * 9, (r() - 0.5) * 9],
        c: TINTS[Math.floor(r() * TINTS.length)],
      })
    }
    return out
  }, [count])
  const last = useRef(-1)

  useLayoutEffect(() => {
    data.forEach((d, i) => ref.current.setColorAt(i, col.set(d.c)))
    ref.current.instanceColor.needsUpdate = true
  }, [data])

  useFrame(() => {
    const s = seg(state.p, FALL_A, FALL_B)
    if (Math.abs(s - last.current) < 1e-5 && last.current >= 0) return
    last.current = s
    const m = ref.current
    for (let i = 0; i < data.length; i++) {
      const d = data[i]
      const u = d.stat ? 1 : clamp((s - d.st) / d.du)
      const k = 1 - u
      o.position.set(d.x, d.y + 10 * (1 - u * u), d.z)
      o.rotation.set(d.rx + k * d.sp[0], d.ry + k * d.sp[1], d.rz + k * d.sp[2])
      o.scale.setScalar(d.stat || u > 0 ? 1 : 0.0001)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo, M.bean, count]} castShadow receiveShadow frustumCulled={false} />
}

/** Beans inside the hopper (the camera flies through them) + a stream dropping in from above. */
export function HopperBeans({ count = 360, stream = 70 }) {
  const ref = useRef()
  const rain = useRef()
  const geo = useMemo(() => beanGeometry(), [])
  const [gx, , gz] = L.GRINDER
  const items = useMemo(() => {
    const r = rng(909)
    const out = []
    for (let i = 0; i < count; i++) {
      const y = 4.95 + r() * 3.1
      const rmax = 0.95 + ((y - 4.7) / 3.9) * 0.62 - 0.14
      const rad = 0.55 + r() * (rmax - 0.55)
      const a = r() * Math.PI * 2
      out.push({ p: [gx + Math.cos(a) * rad, y, gz + Math.sin(a) * rad], rot: [r() * 6, r() * 6, r() * 6], s: 1.55 + r() * 0.4, c: TINTS[Math.floor(r() * TINTS.length)], ph: r() * 6.28 })
    }
    return out
  }, [count, gx, gz])
  const drops = useMemo(() => {
    const r = rng(31)
    return Array.from({ length: stream }, () => ({ a: r() * 6.28, rad: r() * 0.32, ph: r(), sp: [r() * 5, r() * 5, r() * 5], s: 1.5 + r() * 0.5 }))
  }, [stream])

  useLayoutEffect(() => {
    items.forEach((d, i) => ref.current.setColorAt(i, col.set(d.c)))
    ref.current.instanceColor.needsUpdate = true
    drops.forEach((d, i) => rain.current.setColorAt(i, col.set(TINTS[i % TINTS.length])))
    rain.current.instanceColor.needsUpdate = true
  }, [items, drops])

  useFrame(() => {
    const p = state.p
    const active = win(p, 0.17, 0.3, 0.03)
    const grind = win(p, 0.245, 0.3, 0.02)
    const m = ref.current
    const t = GT.value
    if (active > 0.001 || m.userData.dirty) {
      m.userData.dirty = active > 0.001
      const sink = 0.55 * seg(p, 0.23, 0.3)
      for (let i = 0; i < items.length; i++) {
        const d = items[i]
        const jig = grind * 0.018 * Math.sin(t * 24 + d.ph * 9)
        o.position.set(d.p[0] + jig, Math.max(4.75, d.p[1] - sink * (0.4 + 0.6 * ((d.p[1] - 4.9) / 3.1))) + jig * 0.5, d.p[2] - jig)
        o.rotation.set(d.rot[0] + jig * 4, d.rot[1], d.rot[2])
        o.scale.setScalar(d.s)
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
      }
      m.instanceMatrix.needsUpdate = true
    }
    const rm = rain.current
    const ra = win(p, 0.125, 0.255, 0.02)
    rm.visible = ra > 0.002
    if (rm.visible) {
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i]
        const u = (t * 0.55 + d.ph) % 1
        o.position.set(gx + Math.cos(d.a) * d.rad, 11.5 - u * 4.1, gz + Math.sin(d.a) * d.rad)
        o.rotation.set(d.sp[0] * u * 3, d.sp[1] * u * 3, d.sp[2] * u * 3)
        o.scale.setScalar(ra * d.s)
        o.updateMatrix()
        rm.setMatrixAt(i, o.matrix)
      }
      rm.instanceMatrix.needsUpdate = true
    }
  })
  return (
    <>
      <instancedMesh ref={ref} args={[geo, M.bean, count]} frustumCulled={false} />
      <instancedMesh ref={rain} args={[geo, M.bean, stream]} frustumCulled={false} castShadow />
    </>
  )
}

/** A few beans + shavings dressing the hero shot */
export function HeroBeans({ count = 46 }) {
  const ref = useRef()
  const geo = useMemo(() => beanGeometry(), [])
  useLayoutEffect(() => {
    const r = rng(555)
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2
      const rad = 1.5 + r() * 2.8
      o.position.set(L.HERO_CUP[0] + Math.cos(a) * rad * 1.35 + 0.3, 0.045, L.HERO_CUP[2] + Math.sin(a) * rad * 0.8 + 0.6)
      o.rotation.set((r() < 0.4 ? Math.PI : 0) + (r() - 0.5) * 0.4, r() * 6.28, (r() - 0.5) * 0.4)
      o.scale.setScalar(1)
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
      ref.current.setColorAt(i, col.set(TINTS[Math.floor(r() * TINTS.length)]))
    }
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.instanceColor.needsUpdate = true
  }, [count])
  return <instancedMesh ref={ref} args={[geo, M.bean, count]} castShadow receiveShadow />
}
