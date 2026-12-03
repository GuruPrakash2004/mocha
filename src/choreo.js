import { keys, seg, sseg, win, smooth, lerp, Track } from './timeline'
import * as L from './layout'

/**
 * Every prop pose is a PURE function of scroll progress p. Nothing is integrated over time,
 * so scrolling up plays the whole process in reverse — pitchers un-pour, beans un-fall.
 */

/* ---- cup ---- */
export const cupX = (p) => keys(p, [[0.405, L.CUP_MACHINE[0]], [0.438, L.CHOC_CUP[0]], [0.5, L.CHOC_CUP[0]], [0.54, L.HERO_CUP[0]]])
export const cupY = (p) =>
  keys(p, [[0.405, 0.25], [0.438, 0.0], [0.5, 0.0], [0.54, L.HERO_CUP[1]]]) +
  0.42 * Math.sin(Math.PI * seg(p, 0.405, 0.438)) +
  0.42 * Math.sin(Math.PI * seg(p, 0.5, 0.54))
export const cupZ = () => 0.7
export const cupYaw = (p) => keys(p, [[0.5, -0.12], [0.54, -0.5]])

/** liquid surface height inside the cup (from the cup's base) and shader controls */
export const sEsp = (p) => sseg(p, 0.374, 0.406)
export const sChoc = (p) => sseg(p, 0.468, 0.498)
export const sMilk = (p) => sseg(p, 0.646, 0.746)
export const sArt = (p) => sseg(p, 0.772, 0.865)
export const liquidLevel = (p) => 0.07 + 0.12 * sEsp(p) + 0.12 * sChoc(p) + 0.31 * sMilk(p)

/* ---- portafilter ---- */
export function pfPose(p, out = {}) {
  out.x = keys(p, [[0.305, 8], [0.328, 13.4], [0.345, 13.4], [0.366, 19.5]])
  out.y =
    keys(p, [[0.305, L.PF_GRINDER[1]], [0.328, 1.25], [0.345, 1.25], [0.366, 1.38], [0.372, 1.38], [0.384, L.GROUP[1]]]) +
    0.5 * Math.sin(Math.PI * seg(p, 0.305, 0.328)) +
    0.35 * Math.sin(Math.PI * seg(p, 0.345, 0.366))
  out.z = keys(p, [[0.305, L.PF_GRINDER[2]], [0.328, 0.9], [0.345, 0.9], [0.366, 0.7]])
  out.yaw = keys(p, [[0.305, 0], [0.328, -0.25], [0.345, -0.25], [0.366, 0.7], [0.372, 0.7], [0.384, 0]])
  return out
}
export const coffeeFill = (p) => sseg(p, 0.262, 0.3) // 0..1 mound grows under the grinder
export const coffeeTamp = (p) => sseg(p, 0.332, 0.338) * (1 - 0)

/* ---- tamper (origin = base face) ---- */
export function tamperPose(p, out = {}) {
  const rest = [15.2, 0, 2.3]
  const above = [13.4, 3.6, 0.9]
  const press = [13.4, 1.14, 0.9]
  const a = sseg(p, 0.318, 0.326) // rest → above
  const b = sseg(p, 0.326, 0.333) // above → press
  const c = sseg(p, 0.338, 0.344) // press → above
  const d = sseg(p, 0.344, 0.352) // above → rest
  const pos = [0, 0, 0]
  for (let i = 0; i < 3; i++) {
    let v = lerp(rest[i], above[i], a)
    v = lerp(v, press[i], b)
    v = lerp(v, above[i], c)
    v = lerp(v, rest[i], d)
    pos[i] = v
  }
  out.x = pos[0]
  out.y = pos[1]
  out.z = pos[2]
  out.yaw = 0.5 * Math.sin(Math.PI * seg(p, 0.333, 0.34)) // polish twist
  out.tilt = 0
  return out
}

/* ---- pitchers: expressed as spout-tip position + tilt, then converted to a body origin ---- */
const TIP = [0.83, 0.97]
function bodyFromTip(tip, theta, scale, out) {
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const a = TIP[0] * scale
  const b = TIP[1] * scale
  out.x = tip[0] - (a * c + b * s)
  out.y = tip[1] - (-a * s + b * c)
  out.z = tip[2]
  out.theta = theta
  out.tip = tip
  return out
}

const tipM = [0, 0, 0]
const tipJ = [0, 0, 0]

/** milk pitcher: steam station → over the cup → pour → latte art → back to the steam station */
export function milkPose(p, out = {}) {
  const rest = [L.STEAM_PITCHER[0] + TIP[0], TIP[1], L.STEAM_PITCHER[2]]
  const cx = L.HERO_CUP[0]
  const cz = L.HERO_CUP[2]
  const surface = L.HERO_CUP[1] + liquidLevel(p)
  const approach = [cx - 0.95, 2.7, cz]
  const pour0 = [cx - 0.45, 2.35, cz]
  const pour1 = [cx - 0.3, 1.45, cz]
  const art = [cx - 0.12, surface + 0.2, cz - 0.05]
  const a = sseg(p, 0.602, 0.64)
  const b = sseg(p, 0.64, 0.664)
  const c = sseg(p, 0.664, 0.745)
  const d = sseg(p, 0.745, 0.775)
  const ret = sseg(p, 0.872, 0.93)
  const lift = Math.sin(Math.PI * a) * 0.9 + Math.sin(Math.PI * ret) * 1.2
  for (let i = 0; i < 3; i++) {
    let v = lerp(rest[i], approach[i], a)
    v = lerp(v, pour0[i], b)
    v = lerp(v, pour1[i], c)
    v = lerp(v, art[i], d)
    tipM[i] = lerp(v, rest[i], ret)
  }
  tipM[1] += lift
  // wiggle then pull-through along z
  const w = seg(p, 0.778, 0.832)
  const wig = Math.sin(w * Math.PI * 2 * 9) * 0.16 * Math.sin(Math.PI * Math.min(1, w * 1.05)) * (w > 0 && w < 1 ? 1 : 0)
  const pull = sseg(p, 0.834, 0.868)
  tipM[2] += wig - 0.1 * (1 - sseg(p, 0.778, 0.79)) * 0 + pull * 0.95
  tipM[1] += sseg(p, 0.858, 0.872) * 0.25
  const theta = keys(p, [[0.602, 0], [0.64, 0.34], [0.664, 0.95], [0.745, 1.2], [0.775, 1.05], [0.868, 1.0], [0.9, 0]])
  bodyFromTip(tipM, theta, 1, out)
  out.tip = tipM
  out.flow = win(p, 0.652, 0.872, 0.012)
  out.flowThin = sseg(p, 0.834, 0.868)
  return out
}
export const milkSteamLevel = (p) => {
  const steam = 0.47 + 0.12 * sseg(p, 0.505, 0.595)
  const drain = 0.32 * sseg(p, 0.652, 0.745) + 0.1 * sseg(p, 0.775, 0.868)
  return steam - drain
}

/** chocolate jug (scale 0.72) */
const JS = 0.72
export function jugPose(p, out = {}) {
  const rest = [L.CHOC_JUG[0] + TIP[0] * JS, TIP[1] * JS, L.CHOC_JUG[2]]
  const cx = L.CHOC_CUP[0]
  const cz = L.CHOC_CUP[2]
  const surface = liquidLevel(p)
  const approach = [cx - 0.8, 2.3, cz]
  const pour = [cx - 0.3, 1.5, cz]
  const a = sseg(p, 0.444, 0.462)
  const b = sseg(p, 0.462, 0.482)
  const ret = sseg(p, 0.502, 0.53)
  const lift = Math.sin(Math.PI * a) * 0.7 + Math.sin(Math.PI * ret) * 0.7
  for (let i = 0; i < 3; i++) {
    let v = lerp(rest[i], approach[i], a)
    v = lerp(v, pour[i], b)
    tipJ[i] = lerp(v, rest[i], ret)
  }
  tipJ[1] += lift
  const theta = keys(p, [[0.444, 0], [0.462, 0.5], [0.482, 1.15], [0.5, 1.2], [0.53, 0]])
  bodyFromTip(tipJ, theta, JS, out)
  out.tip = tipJ
  out.flow = win(p, 0.468, 0.5, 0.01)
  out.surface = surface
  return out
}
export const JUG_SCALE = JS
export const jugLevel = (p) => 0.55 - 0.22 * sseg(p, 0.47, 0.5)
