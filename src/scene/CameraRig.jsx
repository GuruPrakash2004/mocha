import { useFrame } from '@react-three/fiber'
import { MathUtils } from 'three'
import { camTrack } from '../journey'
import { state, focus, camPos } from '../state'

const out = new Array(10)

/** One persistent camera. Position, look-at, FOV and bokeh are a pure function of scroll progress. */
export default function CameraRig() {
  useFrame(({ camera, size, clock }) => {
    camTrack.eval(state.p, out)
    const t = clock.elapsedTime
    let px = out[0]
    let py = out[1]
    let pz = out[2]
    let yaw = out[8]
    let pitch = out[9]
    // restrained handheld breathing — off for reduced motion
    if (!state.reduced) {
      const d = Math.hypot(px - out[3], py - out[4], pz - out[5])
      const a = 0.004 * Math.min(d, 8)
      const sx = Math.sin(t * 0.61) + 0.5 * Math.sin(t * 1.27 + 1.3)
      const sy = Math.sin(t * 0.53 + 2.1) + 0.5 * Math.sin(t * 1.11)
      px += sx * a
      py += sy * a
      yaw += sy * a * 0.06
      pitch += sx * a * 0.05
    }
    camera.position.set(px, py, pz)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    // keep the subject framed in portrait
    const asp = size.width / size.height
    let fov = out[6]
    if (asp < 1.3) fov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(fov) / 2) * Math.pow(1.3 / asp, 0.78)))
    fov = Math.min(fov, 88)
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    focus.set(out[3], out[4], out[5])
    camPos.copy(camera.position)
    state.bokeh = out[7]
  })
  return null
}
