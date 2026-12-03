import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { EffectComposer, DepthOfField, Bloom, Vignette, Noise, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { state, focus, camPos, setLoader } from '../state'
import { assets } from '../assets'
import { GT } from '../liquid'
import CameraRig from './CameraRig'
import Lights from './Lights'
import Shop from './Shop'
import { Dust, Shafts } from './Atmosphere'
import { win, seg } from '../timeline'
import Props from './Props'

export const TIERS = {
  high: { dpr: [1, 1.75], shadow: 2048, dof: true, dofRes: 0.6, msaa: 4, dust: 650, chaff: 220, bloom: true },
  mid: { dpr: [1, 1.4], shadow: 1536, dof: true, dofRes: 0.4, msaa: 0, dust: 420, chaff: 140, bloom: true },
  low: { dpr: [1, 1.15], shadow: 1024, dof: false, dofRes: 0.3, msaa: 0, dust: 220, chaff: 70, bloom: true },
}
const ORDER = ['low', 'mid', 'high']
const FXP = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('fx') : null
const fx = (n) => FXP === null || FXP.split(',').includes(n)
const BLOOMC = typeof location !== 'undefined' && new URLSearchParams(location.search).has('bloomc')
const NO = typeof location !== 'undefined' ? (new URLSearchParams(location.search).get('no') || '').split(',') : []
const NOPOST = typeof location !== 'undefined' && new URLSearchParams(location.search).has('nopost')

function Clock() {
  useFrame((s, dt) => {
    GT.value += state.reduced ? dt * 0.3 : dt
  })
  return null
}

function Post({ tier }) {
  const t = TIERS[tier]
  const dof = useRef()
  const bloom = useRef()
  useFrame(() => {
    const e = dof.current
    if (e) {
      const dist = camPos.distanceTo(focus)
      e.cocMaterial.focusRange = Math.max(0.9, dist * 0.55)
      e.bokehScale = (state.bokeh ?? 3) * (tier === 'high' ? 1 : 0.8)
    }
    if (bloom.current) bloom.current.intensity = 0.55 * (state.bloom ?? 0.8)
  })
  return (
    <EffectComposer multisampling={t.msaa} depthBuffer>
      {t.dof && fx('dof') ? <DepthOfField ref={dof} target={focus} resolutionScale={t.dofRes} /> : <></>}
      {fx('bloom') ? <Bloom ref={bloom} mipmapBlur={!BLOOMC} luminanceThreshold={0.92} luminanceSmoothing={0.35} intensity={0.5} radius={0.75} /> : <></>}
      {fx('vig') ? <Vignette offset={0.28} darkness={0.72} /> : <></>}
      {fx('noise') ? <Noise opacity={state.reduced ? 0 : 0.032} premultiply /> : <></>}
      {fx('tone') ? <ToneMapping mode={ToneMappingMode.ACES_FILMIC} /> : <></>}
    </EffectComposer>
  )
}

export default function Experience({ onFirstFrame }) {
  const [tier, setTier] = useState(state.mobile ? 'low' : 'high')
  const t = TIERS[tier]
  const step = useCallback((d) => setTier((cur) => ORDER[Math.max(0, Math.min(2, ORDER.indexOf(cur) + d))]), [])
  const done = useRef(false)
  const finish = useCallback(() => { if (!done.current) { done.current = true; onFirstFrame?.() } }, [onFirstFrame])

  return (
    <Canvas
      shadows
      dpr={t.dpr}
      camera={{ fov: 46, near: 0.03, far: 160, position: [-16, 5.6, 22] }}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false, toneMapping: THREE.NoToneMapping }}
      onCreated={({ gl, scene, camera }) => {
        window.__r3f = { gl, scene, camera }
        gl.setClearColor('#070403')
        scene.fog = new THREE.FogExp2('#0b0604', 0.012)
        scene.background = new THREE.Color('#070403')
      }}
      aria-hidden="true"
    >
      <PerformanceMonitor ms={200} iterations={8} bounds={() => [38, 58]} flipflops={3} onDecline={() => step(-1)} onIncline={() => step(1)} />
      <Clock />
      <CameraRig />
      <Suspense fallback={null}>
        <Lights shadowSize={t.shadow} />
        <Shop quality={tier} />
        <Props quality={tier} />
        {!NO.includes('dust') && <Dust count={t.dust} fade={(p) => 1} />}
        {!NO.includes('dust') && <Dust count={t.chaff} color="#b98a55" size={0.9} brightness={0.9} fade={(p) => win(p, 0.06, 0.36, 0.05) * 0.8} />}
        {!NO.includes('shafts') && <Shafts quality={tier} />}
      </Suspense>
      {!NOPOST && <Post tier={tier} />}
      <Warmup done={finish} />
    </Canvas>
  )
}

/**
 * Compile every shader (including ones on hidden objects: streams, steam, liquids) and upload textures
 * while the loader is still up, so scrolling never stalls on first use.
 */
function Warmup({ done }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      await new Promise((r) => setTimeout(r, 80))
      setLoader({ label: 'Compiling shaders', progress: 0.82 })
      const hidden = []
      scene.traverse((o) => {
        if (!o.visible) {
          hidden.push(o)
          o.visible = true
        }
      })
      Object.values(assets).forEach((t) => t && t.isTexture && gl.initTexture(t))
      try {
        await gl.compileAsync(scene, camera)
      } catch (e) {
        try { gl.compile(scene, camera) } catch (e2) { /* first render will compile lazily */ }
      }
      setLoader({ label: 'Focusing the lens', progress: 0.96 })
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      hidden.forEach((o) => (o.visible = false))
      if (!cancelled) done()
    })()
    return () => { cancelled = true }
  }, [gl, scene, camera, done])
  return null
}
