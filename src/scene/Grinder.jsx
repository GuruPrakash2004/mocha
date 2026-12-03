import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { M } from '../materials'
import { lathe, rbox, tube } from '../geo'
import { win, seg, rng } from '../timeline'
import { state } from '../state'
import { GT } from '../liquid'
import * as L from '../layout'
import { HopperBeans } from './Beans'

function boredColumn(w, d, h, r, holeR, holeDz) {
  const sh = new THREE.Shape()
  const x = -w / 2
  const y = -d / 2
  sh.moveTo(x + r, y)
  sh.lineTo(x + w - r, y)
  sh.quadraticCurveTo(x + w, y, x + w, y + r)
  sh.lineTo(x + w, y + d - r)
  sh.quadraticCurveTo(x + w, y + d, x + w - r, y + d)
  sh.lineTo(x + r, y + d)
  sh.quadraticCurveTo(x, y + d, x, y + d - r)
  sh.lineTo(x, y + r)
  sh.quadraticCurveTo(x, y, x + r, y)
  const hole = new THREE.Path()
  hole.absarc(0, -holeDz, holeR, 0, Math.PI * 2, true)
  sh.holes.push(hole)
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 28 })
  g.rotateX(-Math.PI / 2)
  g.translate(0, 0, 0)
  return g
}

function burrGeometry(ro, ri, h, ridges, depth) {
  const g = new THREE.CylinderGeometry(ro, ri, h, 96, 6, true)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const a = Math.atan2(z, x)
    const k = 1 + depth * Math.sin(a * ridges + y * 5) * (0.5 + 0.5 * ((y / h) + 0.5))
    pos.setXYZ(i, x * k, y, z * k)
  }
  g.computeVertexNormals()
  return g
}

/** Grinder: smoked hopper, spinning burrs, and a duct the camera can fly through. */
export default function Grinder({ quality }) {
  const [gx, , gz] = L.GRINDER
  const hopper = useMemo(() => lathe([[0.9, 4.8], [0.95, 4.85], [1.55, 8.55], [1.6, 8.62], [1.52, 8.62], [0.88, 4.88]], 56), [])
  const column = useMemo(() => boredColumn(2.5, 2.6, 3.3, 0.35, 0.46, 0.2), [])
  const collar = useMemo(() => lathe([[0.95, 3.8], [1.3, 3.8], [1.3, 4.72], [1.2, 4.8], [0.95, 4.8], [0.95, 3.8]], 64), [])
  const burrIn = useMemo(() => burrGeometry(0.62, 0.78, 0.55, 28, 0.07), [])
  const burrOut = useMemo(() => burrGeometry(1.0, 0.86, 0.5, 34, 0.06), [])
  const duct = useMemo(() => tube([[gx, 4.0, gz], [gx, 3.7, gz], [gx, 3.0, gz + 0.25], [gx, 2.7, gz + 0.8], [gx, 2.5, -1.35]], 0.34, 40, 14), [gx, gz])
  const spout = useMemo(() => tube([[gx, 3.75, gz], [gx, 3.2, gz + 0.1], [gx, 2.85, gz + 0.7], [gx, 2.5, -1.35]], 0.42, 40, 18), [gx, gz])
  const inner = useRef()
  const outer = useRef()
  const led = useRef()
  useFrame(() => {
    const g = win(state.p, 0.2, 0.31, 0.03)
    const sp = GT.value * 14 * g
    if (inner.current) inner.current.rotation.y = sp
    if (outer.current) outer.current.rotation.y = -sp * 0.35
    if (led.current) led.current.material.color.setRGB(2.4 * (0.5 + g), 0.9 * (0.5 + g), 0.18)
  })
  return (
    <group>
      {/* base + column */}
      <mesh geometry={useMemo(() => rbox(3.6, 0.5, 3.2, 0.2), [])} material={M.darkMetal} position={[gx, 0.25, gz]} castShadow receiveShadow />
      <mesh geometry={column} material={M.brushed} position={[gx, 0.5, gz - 0.2]} castShadow receiveShadow />
      <mesh geometry={collar} material={M.steel} position={[gx, 0, gz]} castShadow receiveShadow />
      {/* display */}
      <mesh position={[gx, 3.05, gz + 1.12]} material={M.black}>
        <boxGeometry args={[1.2, 0.42, 0.06]} />
      </mesh>
      <mesh ref={led} position={[gx, 3.05, gz + 1.16]} material={useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.9, 0.18) }), [])}>
        <planeGeometry args={[0.9, 0.16]} />
      </mesh>
      <mesh position={[gx, 1.45, gz + 1.15]} material={M.chrome} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.22, 0.22, 0.12, 24]} />
      </mesh>
      {/* chute */}
      <mesh geometry={spout} material={M.steel} castShadow />
      <mesh geometry={duct} material={M.ductInner} />
      {/* burrs (seen only while we fly through) */}
      <group position={[gx, 4.5, gz]}>
        <mesh ref={inner} geometry={burrIn} material={M.burr} position={[0, 0.05, 0]} />
        <mesh ref={outer} geometry={burrOut} material={M.burr} position={[0, -0.12, 0]} />
        <mesh position={[0, -0.5, 0]} rotation-x={-Math.PI / 2} material={M.burrFloor}>
          <ringGeometry args={[0.34, 1.0, 48]} />
        </mesh>
      </group>
      {/* hopper */}
      <mesh geometry={hopper} material={M.smoked} />
      <mesh position={[gx, 8.62, gz]} rotation-x={Math.PI / 2} material={M.brass}>
        <torusGeometry args={[1.56, 0.06, 10, 56]} />
      </mesh>
      <HopperBeans count={quality === 'low' ? 170 : 360} stream={quality === 'low' ? 40 : 70} />
    </group>
  )
}

/** Dark-brown grounds streaming from the chute — GPU only. */
export function PowderStream({ count = 520 }) {
  const mat = useMemo(() => {
    const r = rng(404)
    const seeds = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      seeds[i * 4] = r()
      seeds[i * 4 + 1] = r()
      seeds[i * 4 + 2] = r()
      seeds[i * 4 + 3] = r()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: { uTime: GT, uI: { value: 0 }, uPx: { value: 500 }, uTop: { value: L.NOZZLE[1] }, uBot: { value: 1.9 }, uC: { value: new THREE.Vector3(L.NOZZLE[0], 0, L.NOZZLE[2]) } },
      vertexShader: /* glsl */ `
        attribute vec4 aSeed; uniform float uTime,uI,uPx,uTop,uBot; uniform vec3 uC; varying float vA; varying float vS;
        void main(){
          float t = fract(uTime*1.7*(0.75+aSeed.w*0.5) + aSeed.x);
          float ang = aSeed.y*6.2831;
          float rad = (0.05 + 0.2*aSeed.z) * (0.4 + t);
          vec3 p = uC + vec3(cos(ang)*rad, 0.0, sin(ang)*rad);
          p.y = mix(uTop, uBot, t*t);
          vec4 mv = viewMatrix * vec4(p,1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((0.022 + 0.03*aSeed.w) * uPx / max(-mv.z,0.05), 1.0, 22.0);
          vA = uI * (1.0 - smoothstep(0.85,1.0,t)) * smoothstep(0.0,0.05,t);
          vS = aSeed.w;
        }`,
      fragmentShader: /* glsl */ `
        varying float vA; varying float vS;
        void main(){
          vec2 q = gl_PointCoord*2.0-1.0; float r = dot(q,q);
          float a = smoothstep(1.0,0.5,r);
          vec3 c = mix(vec3(0.13,0.065,0.03), vec3(0.28,0.15,0.07), vS);
          gl_FragColor = vec4(c, a*vA);
        }`,
    })
    m.userData.geo = g
    return m
  }, [count])
  const ref = useRef()
  useFrame(({ size, camera, gl }) => {
    const i = win(state.p, 0.262, 0.302, 0.012)
    mat.uniforms.uI.value = i
    if (ref.current) ref.current.visible = i > 0.002
    mat.uniforms.uPx.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360))
  })
  return <points ref={ref} geometry={mat.userData.geo} material={mat} frustumCulled={false} renderOrder={4} />
}
