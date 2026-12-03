import { win, sseg, seg } from '../timeline'
import * as L from '../layout'

/**
 * Fully synthesised spatial soundscape (no audio files to download).
 * Sources are PannerNodes at their station's world position; the AudioListener follows the camera,
 * so the grinder really does sit to your left when you pass it. Starts muted; the toggle needs a user gesture.
 */
const KEY = 'mocha:sound'
let ctx = null
let master = null
let S = null // sources
let lastP = 0
let clinkTimer = 0
const listeners = new Set()
export const audioState = { on: false }

const safe = (fn) => { try { return fn() } catch (e) { return null } }
export const wantsSound = () => safe(() => localStorage.getItem(KEY) === 'on')
export const onSoundChange = (fn) => (listeners.add(fn), () => listeners.delete(fn))
const emit = () => listeners.forEach((f) => f(audioState.on))

function noiseBuffer(c) {
  const len = c.sampleRate * 4
  const b = c.createBuffer(1, len, c.sampleRate)
  const d = b.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
    b6 = w * 0.115926
  }
  return b
}

function build() {
  const c = new (window.AudioContext || window.webkitAudioContext)()
  ctx = c
  master = c.createGain()
  master.gain.value = 0
  const comp = c.createDynamicsCompressor()
  master.connect(comp).connect(c.destination)
  const nb = noiseBuffer(c)
  const noise = () => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; s.loopStart = Math.random() * 2; s.start(); return s }
  const gain = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g }
  const filt = (type, f, q = 0.7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n }
  const pan = (x, y, z) => {
    const p = c.createPanner()
    p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 4; p.rolloffFactor = 1.1; p.maxDistance = 90
    p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z
    return p
  }
  const osc = (type, f) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o }
  S = {}

  // room tone + murmur
  S.room = gain(0); noise().connect(filt('lowpass', 520)).connect(S.room).connect(master)
  S.murmur = gain(0)
  const lfo = osc('sine', 0.17); const lfoG = gain(0.5); lfo.connect(lfoG).connect(S.murmur.gain)
  noise().connect(filt('bandpass', 650, 0.7)).connect(S.murmur).connect(pan(18, 2, -11)).connect(master)

  // rain of beans (ticks)
  S.beans = gain(0); noise().connect(filt('bandpass', 2600, 5)).connect(S.beans).connect(pan(L.BEANS[0], 1, L.BEANS[2])).connect(master)
  const tick = osc('square', 9); const tickG = gain(0.5); tick.connect(tickG).connect(S.beans.gain)

  // grinder
  S.grind = gain(0); const gp = pan(L.GRINDER[0], 3, L.GRINDER[2])
  noise().connect(filt('bandpass', 1700, 1.2)).connect(S.grind)
  osc('sawtooth', 57).connect(filt('lowpass', 380)).connect(S.grind); S.grind.connect(gp).connect(master)

  // espresso pump + stream
  S.pump = gain(0); const pp = pan(L.GROUP[0], 2, L.GROUP[2])
  osc('sine', 96).connect(S.pump); osc('triangle', 48).connect(S.pump)
  noise().connect(filt('highpass', 2800)).connect(S.pump); S.pump.connect(pp).connect(master)

  // pours
  S.choc = gain(0); noise().connect(filt('bandpass', 850, 3)).connect(S.choc).connect(pan(L.CHOC_CUP[0], 1, L.CHOC_CUP[2])).connect(master)
  S.milk = gain(0); noise().connect(filt('bandpass', 1500, 2.5)).connect(S.milk).connect(pan(L.HERO_CUP[0], 1, L.HERO_CUP[2])).connect(master)

  // steam
  S.steam = gain(0); noise().connect(filt('highpass', 3200)).connect(filt('bandpass', 6800, 0.8)).connect(S.steam).connect(pan(L.STEAM_PITCHER[0], 1.5, L.STEAM_PITCHER[2])).connect(master)

  // final warm pad (G + D)
  S.pad = gain(0)
  ;[196, 293.66, 392].forEach((f, i) => { const o = osc('sine', f * (1 + i * 0.001)); const g = gain(0.34 - i * 0.07); o.connect(g).connect(S.pad) })
  S.pad.connect(filt('lowpass', 900)).connect(master)

  S.clink = () => {
    if (!audioState.on) return
    const t = c.currentTime
    const x = -8 + Math.random() * 40
    const p = pan(x, 1, Math.random() * 3 - 1)
    const g = gain(0)
    const f = 2200 + Math.random() * 1800
    ;[1, 1.51, 2.32].forEach((m, i) => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * m; o.connect(g); o.start(t); o.stop(t + 0.9) })
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7)
    g.connect(p).connect(master)
  }
  S.thump = () => {
    if (!audioState.on) return
    const t = c.currentTime
    const o = c.createOscillator(); const g = gain(0)
    o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.18)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
    o.connect(g).connect(pan(L.TAMP[0], 1, L.TAMP[2])).connect(master); o.start(t); o.stop(t + 0.35)
  }
  const loop = () => { S.clink(); clinkTimer = setTimeout(loop, 3500 + Math.random() * 6500) }
  clinkTimer = setTimeout(loop, 1800)
}

export async function setSound(on) {
  if (on && !ctx) safe(build)
  if (!ctx) return
  audioState.on = on
  safe(() => localStorage.setItem(KEY, on ? 'on' : 'off'))
  if (on) await ctx.resume()
  master.gain.cancelScheduledValues(ctx.currentTime)
  master.gain.setTargetAtTime(on ? 0.85 : 0, ctx.currentTime, on ? 0.6 : 0.2)
  if (!on) setTimeout(() => !audioState.on && ctx.suspend(), 900)
  emit()
}

const fwd = [0, 0, -1]
/** call once per frame (cheap: ~12 AudioParam targets) */
export function updateAudio(p, camPos, camQuat) {
  if (!ctx || !audioState.on || !S) return
  const t = ctx.currentTime
  const l = ctx.listener
  // listener follows the camera
  const x = camPos.x, y = camPos.y, z = camPos.z
  const q = camQuat
  const fx = 2 * (q.x * q.z + q.w * q.y), fy = 2 * (q.y * q.z - q.w * q.x), fz = 1 - 2 * (q.x * q.x + q.y * q.y)
  const ux = 2 * (q.x * q.y - q.w * q.z), uy = 1 - 2 * (q.x * q.x + q.z * q.z), uz = 2 * (q.y * q.z + q.w * q.x)
  if (l.positionX) {
    l.positionX.value = x; l.positionY.value = y; l.positionZ.value = z
    l.forwardX.value = -fx; l.forwardY.value = -fy; l.forwardZ.value = -fz
    l.upX.value = ux; l.upY.value = uy; l.upZ.value = uz
  }
  const set = (g, v) => g.gain.setTargetAtTime(v, t, 0.12)
  set(S.room, 0.16)
  set(S.murmur, 0.07 * (1 - 0.7 * seg(p, 0.2, 0.4)) * 0.8)
  set(S.beans, 0.35 * win(p, 0.075, 0.2, 0.03))
  set(S.grind, 0.32 * win(p, 0.215, 0.305, 0.02))
  set(S.pump, 0.2 * win(p, 0.368, 0.408, 0.01))
  set(S.choc, 0.3 * win(p, 0.468, 0.5, 0.01))
  set(S.steam, 0.32 * win(p, 0.5, 0.64, 0.03))
  set(S.milk, 0.28 * win(p, 0.652, 0.872, 0.012))
  set(S.pad, 0.06 * sseg(p, 0.9, 1))
  if ((lastP - 0.334) * (p - 0.334) < 0) S.thump()
  lastP = p
}

export function disposeAudio() {
  clearTimeout(clinkTimer)
  safe(() => ctx && ctx.close())
  ctx = null
  S = null
}
