import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GT } from '../liquid'
import { rng, win, seg } from '../timeline'
import { state, focus, camPos } from '../state'

const SOFT = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
`

/** GPU dust / chaff. Wraps around the focus point, so it's always present, never simulated on the CPU. */
export function Dust({ count = 700, color = '#ffd9a0', size = 1, box = [34, 15, 26], opacity = 1, fade, brightness = 1 }) {
  const mat = useMemo(() => {
    const r = rng(count * 7 + 3)
    const seeds = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      seeds[i * 4] = r()
      seeds[i * 4 + 1] = r()
      seeds[i * 4 + 2] = r()
      seeds[i * 4 + 3] = 0.35 + r() * 0.65
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: {
        uTime: GT,
        uC: { value: new THREE.Vector3() },
        uCam: { value: new THREE.Vector3() },
        uBox: { value: new THREE.Vector3(...box) },
        uSize: { value: size },
        uOp: { value: 1 },
        uPx: { value: 600 },
        uCol: { value: new THREE.Color(color).multiplyScalar(brightness) },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aSeed;
        uniform float uTime, uSize, uPx, uOp; uniform vec3 uC, uCam, uBox;
        varying float vA;
        ${SOFT}
        void main(){
          vec3 p = aSeed.xyz * uBox;
          p += vec3(sin(uTime*0.11 + aSeed.x*30.0), cos(uTime*0.09 + aSeed.y*40.0)*0.6 + uTime*0.045*aSeed.w, sin(uTime*0.1 + aSeed.z*20.0)) * 1.3;
          vec3 w = uC + mod(p - uC + uBox*0.5, uBox) - uBox*0.5;
          vec4 mv = viewMatrix * vec4(w, 1.0);
          float d = -mv.z;
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uSize * aSeed.w * uPx / max(d, 0.1), 1.0, 46.0);
          float tw = 0.55 + 0.45*sin(uTime*(0.7+aSeed.w*1.6) + aSeed.x*60.0);
          float pat = 0.25 + 0.95*vn(w.xz*0.16 + w.y*0.09);
          vA = tw * pat * smoothstep(0.35, 2.2, d) * (1.0 - smoothstep(14.0, 30.0, d)) * uOp;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uCol; varying float vA;
        void main(){
          vec2 q = gl_PointCoord*2.0-1.0; float r = dot(q,q);
          float a = smoothstep(1.0, 0.0, r);
          gl_FragColor = vec4(min(uCol * a * a * vA, vec3(4.0)), 1.0);
        }`,
    })
    m.userData.geo = g
    return m
  }, [count, color, size, brightness])
  useFrame(({ size: s, camera, gl }) => {
    const u = mat.uniforms
    u.uC.value.copy(camPos).lerp(focus, 0.55)
    u.uPx.value = (s.height * gl.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360)) * 0.01
    u.uOp.value = (fade ? fade(state.p) : 1) * opacity * (state.reduced ? 0.7 : 1)
  })
  return <points geometry={mat.userData.geo} material={mat} frustumCulled={false} />
}

/** Sun shafts: crossed additive slabs from the window, softly noise-modulated, faded near the lens. */
export function Shafts({ quality }) {
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, 1, 1), [])
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
        uniforms: { uTime: GT, uI: { value: 1 }, uCol: { value: new THREE.Color(1.0, 0.68, 0.36) } },
        vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: /* glsl */ `
          uniform float uTime, uI; uniform vec3 uCol; varying vec2 vUv; varying vec3 vW;
          ${SOFT}
          void main(){
            float across = 1.0 - abs(vUv.x*2.0-1.0);
            across = pow(max(across, 0.0), 1.6);
            float along = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
            float n = 0.65 + 0.7*vn(vec2(vUv.y*9.0 - uTime*0.05, vUv.x*3.0 + uTime*0.03));
            float d = length(cameraPosition - vW);
            float near = smoothstep(2.0, 9.0, d);
            gl_FragColor = vec4(min(uCol * across * along * n * near * uI * 0.085, vec3(2.0)), 1.0);
          }`,
      }),
    [],
  )
  const beams = useMemo(() => {
    const out = []
    const L = quality === 'low' ? 3 : 5
    for (let i = 0; i < L; i++) {
      const z = -9 + i * 5.2
      out.push({ z, w: 3.2 + (i % 3) * 0.8 })
    }
    return out
  }, [quality])
  useFrame(() => {
    mat.uniforms.uI.value = (0.9 - 0.55 * seg(state.p, 0.1, 0.34)) * (1 - 0.8 * seg(state.p, 0.34, 0.6)) + 0.35 * seg(state.p, 0.85, 1)
  })
  const dir = useMemo(() => new THREE.Vector3(1, -0.42, 0.1).normalize(), [])
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), [dir])
  return (
    <group>
      {beams.map((b, i) => (
        <group key={i} position={[-33, 14, b.z]} quaternion={q}>
          {[0, Math.PI / 2].map((r) => (
            <mesh key={r} geometry={geo} material={mat} rotation-y={r} position={[0, 30, 0]} scale={[b.w, 60, 1]} frustumCulled={false} />
          ))}
        </group>
      ))}
    </group>
  )
}

/** Steam: soft rising puffs, GPU only. `follow` (Object3D) supplies the emitter's world position. */
export function Steam({ follow, offset = [0, 0, 0], position = [0, 0, 0], intensity, count = 70, height = 3, radius = 0.35, size = 1, speed = 0.22, kind = 'steam' }) {
  const group = useRef()
  const mat = useMemo(() => {
    const r = rng(count * 13 + 5)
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
      uniforms: {
        uTime: GT,
        uI: { value: 0 },
        uPx: { value: 600 },
        uH: { value: height },
        uR: { value: radius },
        uS: { value: size },
        uSpeed: { value: speed },
        uCol: { value: new THREE.Color(kind === 'steam' ? '#f1e6d8' : '#fff4e6') },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aSeed;
        uniform float uTime, uI, uPx, uH, uR, uS, uSpeed; varying float vA; varying float vRot;
        void main(){
          float life = fract(uTime*uSpeed*(0.7+aSeed.w*0.6) + aSeed.x);
          float ang = aSeed.y*6.2831;
          vec3 p = vec3(cos(ang), 0.0, sin(ang)) * uR * sqrt(aSeed.z) * (1.0 - 0.4*life);
          float rise = life * uH;
          p.y += rise;
          float curl = life * life;
          p.x += sin(life*5.0 + aSeed.y*20.0 + uTime*0.4) * 0.28 * curl * uR * 3.0 + 0.22*curl;
          p.z += cos(life*4.0 + aSeed.z*20.0 + uTime*0.35) * 0.22 * curl * uR * 3.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float grow = 0.35 + 1.25*life;
          gl_PointSize = clamp(uS * grow * (0.7+aSeed.w*0.6) * uPx / max(-mv.z, 0.1), 1.0, 220.0);
          vA = smoothstep(0.0, 0.12, life) * pow(max(1.0 - life, 0.0), 1.6) * uI * 0.34;
          vRot = aSeed.y * 6.28;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uCol; varying float vA; varying float vRot;
        float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
        void main(){
          vec2 q = gl_PointCoord*2.0-1.0;
          float c = cos(vRot), s = sin(vRot); q = mat2(c,-s,s,c)*q;
          float r = length(q);
          float n = vn(q*2.6 + vRot*3.0)*0.65 + vn(q*5.5 - vRot)*0.35;
          float a = smoothstep(1.0, 0.1, r) * (0.55 + 0.9*n);
          gl_FragColor = vec4(uCol, a * vA);
        }`,
    })
    m.userData.geo = g
    return m
  }, [count, height, radius, size, speed, kind])
  useFrame(({ size: s, camera, gl }) => {
    const g = group.current
    if (follow?.current) {
      follow.current.getWorldPosition(g.position)
      g.position.x += offset[0]
      g.position.y += offset[1]
      g.position.z += offset[2]
    }
    const u = mat.uniforms
    u.uI.value = intensity(state.p) * (state.reduced ? 0.6 : 1)
    g.visible = u.uI.value > 0.003
    u.uPx.value = (s.height * gl.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360))
  })
  return (
    <group ref={group} position={position} visible={false}>
      <points geometry={mat.userData.geo} material={mat} frustumCulled={false} renderOrder={5} />
    </group>
  )
}
