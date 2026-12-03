import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GT } from '../liquid'

/**
 * A pour stream built entirely in the vertex shader: parabolic arc, taper, wobble,
 * and a head/tail window so it can start, run and break off as a pure function of scroll.
 * Zero CPU geometry updates — only 6 uniforms per frame.
 */
const U = 36
const V = 12
function streamGeometry() {
  const g = new THREE.BufferGeometry()
  const uv = []
  const idx = []
  const pos = new Float32Array((U + 1) * (V + 1) * 3)
  for (let i = 0; i <= U; i++) {
    for (let j = 0; j <= V; j++) uv.push(i / U, (j / V) * Math.PI * 2)
  }
  for (let i = 0; i < U; i++) {
    for (let j = 0; j < V; j++) {
      const a = i * (V + 1) + j
      const b = a + V + 1
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('aUV', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

const PRESETS = {
  espresso: { a: [0.2, 0.09, 0.025], b: [1.0, 0.5, 0.12], spec: 1.4, sss: 1.1, flow: 7 },
  chocolate: { a: [0.1, 0.045, 0.022], b: [0.5, 0.2, 0.07], spec: 2.2, sss: 0.25, flow: 2.2 },
  milk: { a: [0.93, 0.88, 0.8], b: [1.0, 0.82, 0.6], spec: 1.2, sss: 0.15, flow: 4.5 },
}

function streamMaterial(kind, radius) {
  const P = PRESETS[kind]
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: GT,
      uLen: { value: 1 },
      uSx: { value: 0 },
      uR: { value: radius },
      uHead: { value: 0 },
      uTail: { value: 0 },
      uWob: { value: 1 },
      uA: { value: new THREE.Vector3(...P.a) },
      uB: { value: new THREE.Vector3(...P.b) },
      uSpec: { value: P.spec },
      uSss: { value: P.sss },
      uFlow: { value: P.flow },
      uL: { value: new THREE.Vector3(-0.45, 0.8, 0.4).normalize() },
    },
    vertexShader: /* glsl */ `
      attribute vec2 aUV;
      uniform float uTime, uLen, uSx, uR, uHead, uTail, uWob;
      varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main(){
        float u = aUV.x; float phi = aUV.y;
        float s = sqrt(max(u, 0.0006));
        vec3 C = vec3(uSx * s, -uLen * u, 0.0);
        C.z += sin(u*9.0 + uTime*3.0) * 0.02 * uWob * u;
        vec3 Nn = normalize(vec3(uLen, uSx*0.5/s, 0.0));
        vec3 B = vec3(0.0,0.0,1.0);
        float r = uR * (1.0 - 0.5*u) * (1.0 + 0.4*(1.0 - smoothstep(0.0,0.18,u)));
        r *= 1.0 + uWob*0.1*sin(u*38.0 - uTime*14.0);
        r *= 1.0 - smoothstep(uHead-0.05, uHead, u);
        r *= smoothstep(uTail, uTail+0.05, u);
        if (uHead <= uTail + 0.002) r = 0.0;
        vec3 dir = cos(phi)*Nn + sin(phi)*B;
        vec3 P = C + r*dir;
        vec4 wp = modelMatrix * vec4(P, 1.0);
        vW = wp.xyz;
        vN = normalize(mat3(modelMatrix) * dir);
        vUv = vec2(phi, u);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uLen, uSpec, uSss, uFlow;
      uniform vec3 uA, uB, uL;
      varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vW);
        float flow = n2(vec2(vUv.x*1.6, vUv.y*uLen*5.0 - uTime*uFlow));
        N = normalize(N + (flow-0.5)*0.12);
        float ndv = max(dot(N,V), 0.0);
        float fres = pow(clamp(1.0 - ndv, 0.0, 1.0), 3.0);
        vec3 R = reflect(-V, N);
        vec3 env = mix(vec3(0.05,0.03,0.02), vec3(1.2,0.8,0.5), smoothstep(-0.2,0.9,R.y));
        float spec = pow(max(dot(R, uL), 0.0), 120.0) * uSpec * 3.0;
        float back = pow(max(dot(-V, uL), 0.0), 2.0);
        vec3 col = uA * (0.25 + 0.75*max(dot(N,uL),0.0));
        col += uB * back * uSss * (0.4 + 0.6*(1.0-ndv));
        col += env * fres * 0.55 + spec;
        col *= 0.9 + 0.2*flow;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  })
}

/**
 * drive(group, uniforms, state) is called every frame; set group.position, group.visible and
 * uniforms.uLen/uSx/uHead/uTail/uWob there.
 */
export function Stream({ kind = 'milk', radius = 0.05, drive }) {
  const geo = useMemo(streamGeometry, [])
  const mat = useMemo(() => streamMaterial(kind, radius), [kind, radius])
  const group = useRef()
  useFrame(() => group.current && drive(group.current, mat.uniforms))
  return (
    <group ref={group} visible={false}>
      <mesh geometry={geo} material={mat} frustumCulled={false} />
    </group>
  )
}
