import { useFrame } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import { state } from '../state'
import { sseg } from '../timeline'
import * as L from '../layout'
import { updateAudio } from '../audio/audio'
import { HOTSPOTS } from '../hotspots'

/** Hotspots are DOM nodes positioned by projecting 3D anchors — zero React re-renders per frame. */

const v = new THREE.Vector3()
const tmp = new THREE.Euler()
let els = null

export default function Hotspots() {
  useEffect(() => {
    els = HOTSPOTS.map((h) => document.querySelector(`[data-hs="${h.id}"]`))
    const ptr = state.pointer
    let down = false
    let lx = 0
    const canvas = document.querySelector('#stage canvas')
    const onDown = (e) => { if (state.p > 0.93) { down = true; lx = e.clientX; ptr.dragging = true } }
    const onMove = (e) => {
      if (state.p > 0.93) {
        ptr.nx = (e.clientX / innerWidth) * 2 - 1
        if (down) { ptr.target += (e.clientX - lx) * 0.012; lx = e.clientX }
      }
    }
    const onUp = () => { down = false; ptr.dragging = false }
    canvas?.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      canvas?.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [])

  useFrame(({ camera, size, clock }) => {
    const p = state.p
    const ptr = state.pointer
    // interactive cup: drag target + gentle idle sway, all released when scrolling back up
    const vis = sseg(p, 0.94, 0.985)
    if (ptr.target === undefined) ptr.target = 0
    if (vis < 0.01) ptr.target *= 0.9
    const idle = state.reduced ? 0 : Math.sin(clock.elapsedTime * 0.5) * 0.12 + (ptr.nx || 0) * 0.18
    ptr.dragYaw += ((ptr.target + idle) * vis - ptr.dragYaw) * 0.1

    // spatial audio follows the camera
    updateAudio(p, camera.position, camera.quaternion)

    if (!els) return
    const over = state.over || 0
    const a = vis * (1 - over)
    for (let i = 0; i < HOTSPOTS.length; i++) {
      const el = els[i]
      if (!el) continue
      if (a < 0.01) { if (el.dataset.on !== '0') { el.style.opacity = 0; el.style.pointerEvents = 'none'; el.dataset.on = '0' } continue }
      const [ax, ay, az] = HOTSPOTS[i].a
      const yaw = -0.5 + ptr.dragYaw
      const c = Math.cos(yaw)
      const s = Math.sin(yaw)
      v.set(L.HERO_CUP[0] + ax * c + az * s, L.HERO_CUP[1] + ay, L.HERO_CUP[2] - ax * s + az * c).project(camera)
      const x = (v.x * 0.5 + 0.5) * size.width
      const y = (-v.y * 0.5 + 0.5) * size.height
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      el.style.opacity = (v.z < 1 ? a : 0).toFixed(3)
      el.style.pointerEvents = a > 0.6 ? 'auto' : 'none'
      el.dataset.on = '1'
    }
  })
  return null
}
