import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { state } from '../state'
import { seg, sseg, win, keys } from '../timeline'
import * as C from '../choreo'
import * as L from '../layout'
import { cupInnerRadius } from '../geo'
import { BeanPile, HeroBeans } from './Beans'
import Grinder, { PowderStream } from './Grinder'
import Machine, { Portafilter, Tamper } from './Machine'
import { Cup, SaucerSet } from './Cup'
import { Pitcher } from './Pitcher'
import { ChocolateStation, SteamStation } from './Stations'
import { Stream } from './Stream'
import { Steam } from './Atmosphere'
import { M } from '../materials'
import Hotspots from './Hotspots'

/** Per-frame cache so every consumer (props, streams, hotspots, audio) sees the same pose without recomputing. */
const P = {
  p: -1,
  pf: {},
  tamper: {},
  milk: {},
  jug: {},
  cup: { x: 0, y: 0, z: 0.7, yaw: 0, level: 0.07 },
}
export function poses() {
  const p = state.p
  if (P.p === p) return P
  P.p = p
  C.pfPose(p, P.pf)
  C.tamperPose(p, P.tamper)
  C.milkPose(p, P.milk)
  C.jugPose(p, P.jug)
  P.cup.x = C.cupX(p)
  P.cup.y = C.cupY(p)
  P.cup.yaw = C.cupYaw(p)
  P.cup.level = C.liquidLevel(p)
  return P
}
export { P as posesRef }

const wp = new THREE.Vector3()

export default function Props({ quality }) {
  const cup = useRef()
  const cupApi = useRef()
  const pf = useRef()
  const bed = useRef()
  const dome = useRef()
  const tamper = useRef()
  const milk = useRef()
  const milkApi = useRef()
  const jug = useRef()
  const jugApi = useRef()
  const cupSteam = useRef()
  const milkSteam = useRef()
  const potSteam = useRef()
  const low = quality === 'low'

  useFrame(() => {
    const p = state.p
    const S = poses()

    /* cup + liquid */
    const g = cup.current
    g.position.set(S.cup.x, S.cup.y, 0.7)
    g.rotation.y = S.cup.yaw + state.pointer.dragYaw
    const { liquid, uniforms } = cupApi.current
    const lvl = S.cup.level
    liquid.visible = p > 0.373
    liquid.position.y = lvl
    liquid.scale.setScalar(cupInnerRadius(lvl) + 0.006)
    uniforms.uEsp.value = C.sEsp(p)
    uniforms.uChoc.value = C.sChoc(p)
    uniforms.uMilk.value = C.sMilk(p)
    uniforms.uArt.value = C.sArt(p)
    uniforms.uSwirl.value = 1.2 * win(p, 0.468, 0.52, 0.02) + 3.0 * win(p, 0.646, 0.78, 0.04)
    uniforms.uRip.value = 0.8 * win(p, 0.376, 0.405, 0.01) + win(p, 0.47, 0.5, 0.01) + win(p, 0.655, 0.87, 0.02)

    /* portafilter + coffee */
    const f = S.pf
    pf.current.position.set(f.x, f.y, f.z)
    pf.current.rotation.y = f.yaw
    const fill = C.coffeeFill(p)
    const tamp = C.coffeeTamp(p)
    const bedH = 0.04 + 0.2 * Math.min(1, fill * 1.6) - 0.03 * tamp
    const domeH = Math.max(0, (fill - 0.55) / 0.45) * 0.17 * (1 - tamp)
    bed.current.scale.set(1, bedH, 1)
    bed.current.position.y = -0.34 + bedH / 2
    dome.current.scale.set(1, Math.max(0.0001, domeH / 0.268), 1)
    dome.current.position.y = -0.34 + bedH
    dome.current.visible = domeH > 0.004

    /* tamper */
    const t = S.tamper
    tamper.current.position.set(t.x, t.y, t.z)
    tamper.current.rotation.y = t.yaw

    /* milk pitcher */
    const m = S.milk
    const mg = milkApi.current.group
    mg.position.set(m.x, m.y, m.z)
    mg.rotation.z = -m.theta
    const mlvl = milkApi.current.lvl
    const level = C.milkSteamLevel(p)
    mlvl.position.y = level
    mlvl.rotation.z = m.theta * 0.92
    mlvl.scale.setScalar(Math.max(0.06, 0.43 * (1 - 0.32 * Math.min(1.2, m.theta))))
    mlvl.visible = level > 0.05

    /* chocolate jug */
    const j = S.jug
    const jg = jugApi.current.group
    jg.position.set(j.x, j.y, j.z)
    jg.rotation.z = -j.theta
    const jl = jugApi.current.lvl
    jl.position.y = C.jugLevel(p)
    jl.rotation.z = j.theta * 0.92
    jl.scale.setScalar(Math.max(0.06, 0.43 * (1 - 0.32 * Math.min(1.2, j.theta))))
  })

  /* ---------- pours (drive callbacks read the shared cache, so no frame lag) ---------- */
  const espDrive = (sign) => (g, u) => {
    const p = state.p
    const S = poses()
    const a = sseg(p, 0.372, 0.381)
    const b = sseg(p, 0.397, 0.405)
    g.visible = a > 0.001 && b < 0.999
    if (!g.visible) return
    const f = S.pf
    const cy = Math.cos(f.yaw)
    const sy = Math.sin(f.yaw)
    const y0 = f.y - 0.66
    g.position.set(f.x + sign * 0.09 * cy, y0, f.z - sign * 0.09 * sy)
    u.uLen.value = Math.max(0.05, y0 - (S.cup.y + S.cup.level))
    u.uSx.value = 0
    u.uHead.value = a
    u.uTail.value = b
    u.uWob.value = 0.35
  }
  const chocDrive = (g, u) => {
    const p = state.p
    const S = poses()
    const a = sseg(p, 0.468, 0.477)
    const b = sseg(p, 0.493, 0.502)
    g.visible = a > 0.001 && b < 0.999
    if (!g.visible) return
    const tip = S.jug.tip
    const dx = S.cup.x - tip[0]
    const dz = S.cup.z - tip[2]
    g.position.set(tip[0], tip[1], tip[2])
    g.rotation.y = Math.atan2(-dz, dx)
    u.uSx.value = Math.hypot(dx, dz) * 0.96
    u.uLen.value = Math.max(0.05, tip[1] - (S.cup.y + S.cup.level))
    u.uHead.value = a
    u.uTail.value = b
    u.uWob.value = 0.25
  }
  const milkDrive = (g, u) => {
    const p = state.p
    const S = poses()
    const a = sseg(p, 0.652, 0.666)
    const b = sseg(p, 0.862, 0.874)
    g.visible = a > 0.001 && b < 0.999
    if (!g.visible) return
    const tip = S.milk.tip
    const art = sseg(p, 0.745, 0.775)
    const tz = THREE.MathUtils.lerp(S.cup.z, tip[2], art)
    const dx = S.cup.x - tip[0]
    const dz = tz - tip[2]
    g.position.set(tip[0], tip[1], tip[2])
    g.rotation.y = Math.atan2(-dz, dx)
    u.uSx.value = Math.hypot(dx, dz) * (0.9 + 0.1 * art)
    u.uLen.value = Math.max(0.04, tip[1] - (S.cup.y + S.cup.level))
    u.uHead.value = a
    u.uTail.value = b
    u.uWob.value = 0.5 + 0.6 * art
  }

  const cupAnchor = useRef()
  return (
    <>
      <BeanPile count={low ? 220 : 420} />
      <HeroBeans count={low ? 20 : 46} />
      <Grinder quality={quality} />
      <PowderStream count={low ? 240 : 520} />
      <Machine />
      <ChocolateStation />
      <SteamStation />
      <SaucerSet />

      <Portafilter ref={pf} bed={bed} dome={dome} />
      <Tamper ref={tamper} />

      <group ref={cup}>
        <Cup api={cupApi} />
        <group ref={cupAnchor} position={[0, 0.7, 0]} />
      </group>

      <Pitcher api={milkApi} ref={milk} mode={1} />
      <Pitcher api={jugApi} ref={jug} mode={2} scale={C.JUG_SCALE} material={M.copper} />

      <Stream kind="espresso" radius={0.034} drive={espDrive(-1)} />
      <Stream kind="espresso" radius={0.034} drive={espDrive(1)} />
      <Stream kind="chocolate" radius={0.075} drive={chocDrive} />
      <Stream kind="milk" radius={0.07} drive={milkDrive} />

      {/* steam: pitcher, cup, chocolate pot */}
      <Steam
        follow={milk}
        offset={[0, 0.95, 0]}
        intensity={(p) => sseg(p, 0.495, 0.53) * (1 - 0.85 * sseg(p, 0.6, 0.65)) * 1.15}
        count={low ? 36 : 70}
        height={3.2}
        radius={0.3}
        size={0.9}
      />
      <Steam
        follow={cupAnchor}
        intensity={(p) => 0.18 * win(p, 0.4, 0.5, 0.02) + 0.3 * win(p, 0.7, 0.76, 0.02) + 0.5 * sseg(p, 0.885, 0.93)}
        count={low ? 40 : 80}
        height={3.4}
        radius={0.32}
        size={0.95}
      />
      <Steam
        position={[L.CHOC_POT[0], 1.3, L.CHOC_POT[2]]}
        intensity={(p) => 0.4 * win(p, 0.4, 0.54, 0.04)}
        count={low ? 24 : 44}
        height={2.4}
        radius={0.7}
        size={0.8}
      />
      <Hotspots />
    </>
  )
}
