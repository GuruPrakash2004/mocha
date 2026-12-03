import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { gradeTrack } from '../journey'
import { state, focus } from '../state'

const g = new Array(10)
const KEY = 620
const RIM = 520

/**
 * A tiny film crew: the key follows the focus point (so shadow texels stay dense where we look),
 * a rim light separates liquids from the dark, and the whole rig is re-gelled per scene by gradeTrack.
 */
export default function Lights({ shadowSize = 2048 }) {
  const key = useRef()
  const rim = useRef()
  const hemi = useRef()
  const keyT = useMemo(() => new THREE.Object3D(), [])
  const rimT = useMemo(() => new THREE.Object3D(), [])
  const scene = useThree((s) => s.scene)

  useFrame(() => {
    gradeTrack.eval(state.p, g)
    const [r, gg, b, ki, ri, ex, , fogD, env] = [g[0], g[1], g[2], g[3], g[4], g[5], g[6], g[7], g[8]]
    // g indices: 0..2 colour, 3 key, 4 rim, 5 exposure, 6 bloom, 7 fog, 8 env
    key.current.position.set(focus.x - 4.5, focus.y + 8.5, focus.z + 6.5)
    keyT.position.copy(focus)
    key.current.color.setRGB(r, gg, b)
    key.current.intensity = KEY * ki * ex
    rim.current.position.set(focus.x + 3.5, focus.y + 4.5, focus.z - 8)
    rimT.position.copy(focus)
    rim.current.intensity = RIM * ri * ex
    hemi.current.intensity = 0.14 * ex
    scene.environmentIntensity = env * ex
    if (scene.fog) scene.fog.density = fogD
    state.bloom = g[6]
  })

  return (
    <>
      <primitive object={keyT} />
      <primitive object={rimT} />
      <hemisphereLight ref={hemi} args={['#ffd7a0', '#1a0d06', 0.14]} />
      <spotLight
        ref={key}
        target={keyT}
        angle={0.7}
        penumbra={1}
        decay={2}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.00025}
        shadow-normalBias={0.025}
        shadow-camera-near={2}
        shadow-camera-far={42}
        shadow-radius={4}
      />
      <spotLight ref={rim} target={rimT} angle={0.5} penumbra={1} decay={2} color="#ffd9b0" />
      <Environment resolution={256} frames={1} background={false}>
        <Lightformer form="rect" intensity={3} color="#ffb067" position={[-9, 5, 4]} rotation-y={Math.PI / 2.4} scale={[16, 8, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffdcae" position={[0, 9, 1]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
        <Lightformer form="circle" intensity={5} color="#ff9a40" position={[7, 3, -7]} scale={3.2} />
        <Lightformer form="circle" intensity={3} color="#ffb877" position={[-6, 4, -8]} scale={2.4} />
        <Lightformer form="rect" intensity={1.2} color="#8a5a34" position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[24, 24, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#dfe8f2" position={[0, 7, -2]} rotation-x={Math.PI / 2} scale={[14, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#e6edf5" position={[11, 3, 3]} rotation-y={-Math.PI / 2} scale={[8, 1.0, 1]} />
        <Lightformer form="rect" intensity={1.0} color="#ffe6c4" position={[8, 2, 9]} rotation-y={Math.PI} scale={[12, 4, 1]} />
      </Environment>
    </>
  )
}
