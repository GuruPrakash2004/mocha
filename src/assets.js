import * as THREE from 'three'
import { setLoader } from './state'
import { rng, clamp } from './timeline'

/* ---------- tileable value noise (hash based, no tables) ---------- */
function hash(ix, iy, s) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 2147483647)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function vnoise(x, y, px, py, s) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const x0 = ((xi % px) + px) % px
  const x1 = (x0 + 1) % px
  const y0 = ((yi % py) + py) % py
  const y1 = (y0 + 1) % py
  const a = hash(x0, y0, s)
  const b = hash(x1, y0, s)
  const c = hash(x0, y1, s)
  const d = hash(x1, y1, s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
function fbm(x, y, px, py, oct, s) {
  let a = 0.5
  let f = 1
  let sum = 0
  for (let i = 0; i < oct; i++) {
    sum += a * vnoise(x * f, y * f, px * f, py * f, s + i * 17)
    f *= 2
    a *= 0.5
  }
  return sum
}
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
function toTexture(c, { srgb = true, repeat = false, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = aniso
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.needsUpdate = true
  return t
}

/* ---------- wood (walnut counter / oak floor) ---------- */
function makeWood({ w = 1024, h = 512, base = [58, 34, 20], light = [118, 74, 42], planks = 4, seed = 3 }) {
  const c = canvas(w, h)
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(w, h)
  const d = img.data
  const plankH = h / planks
  for (let y = 0; y < h; y++) {
    const pi = Math.floor(y / plankH)
    const tone = 0.82 + hash(pi, 7, seed) * 0.36
    for (let x = 0; x < w; x++) {
      const u = x / w
      const v = y / h
      // long stretched grain, periodic in x so planks tile along the counter
      const n1 = fbm(u * 6, v * 70 + pi * 5, 6, 70, 4, seed)
      const n2 = fbm(u * 3 + n1 * 0.6, v * 14, 3, 14, 3, seed + 9)
      const ring = 0.5 + 0.5 * Math.sin((n1 * 9 + n2 * 5 + v * 30) * 3.1)
      const g = clamp(0.35 + n1 * 0.55 + ring * 0.22)
      let seam = 1
      const dy = y - pi * plankH
      if (dy < 2 || dy > plankH - 2) seam = 0.35
      const k = tone * g * seam
      const i = (y * w + x) * 4
      d[i] = base[0] + (light[0] - base[0]) * k
      d[i + 1] = base[1] + (light[1] - base[1]) * k
      d[i + 2] = base[2] + (light[2] - base[2]) * k
      d[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

/* ---------- speckled slate glaze for the cup ---------- */
function makeGlaze(size = 512) {
  const c = canvas(size, size)
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(size, size)
  const d = img.data
  const r = rng(11)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      const n = fbm(u * 5, v * 5, 5, 5, 4, 21)
      const m = fbm(u * 9, v * 9, 9, 9, 3, 33)
      const blue = smoothstep(0.35, 0.7, n)
      const rust = smoothstep(0.55, 0.85, m) * 0.5
      let R = 38 + blue * 22 + rust * 38
      let G = 50 + blue * 28 + rust * 12
      let B = 58 + blue * 30 - rust * 14
      if (r() < 0.012) {
        const s = r()
        R = 150 + s * 70
        G = 100 + s * 50
        B = 70 + s * 30
      }
      const i = (y * size + x) * 4
      d[i] = R
      d[i + 1] = G
      d[i + 2] = B
      d[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

/* ---------- dark plaster for the back wall ---------- */
function makePlaster(size = 512) {
  const c = canvas(size, size)
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(size, size)
  const d = img.data
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      const n = fbm(u * 4, v * 4, 4, 4, 5, 41)
      const k = 0.55 + n * 0.6
      const i = (y * size + x) * 4
      d[i] = 46 * k
      d[i + 1] = 30 * k
      d[i + 2] = 20 * k
      d[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

/* ---------- latte art: nested rings dragged by a pull-through = heart ---------- */
export function makeLatteArt(size = 768) {
  const c = canvas(size, size)
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(size, size)
  const d = img.data
  const A = 0.62 // pull-through drag distance
  const sigma = 0.16
  const white = [250, 240, 222]
  const line = [140, 84, 40]
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = (px / (size - 1)) * 2 - 1
      const y = 1 - (py / (size - 1)) * 2 // +y up
      const rr = Math.hypot(x, y)
      // pull-through: material on the centre line is dragged downward, strongest at the top
      const g = Math.exp(-(x * x) / (2 * sigma * sigma))
      const drag = A * smoothstep(-0.95, 0.45, y) * g
      // hand-poured wiggle
      const wig = 0.022 * Math.sin(y * 15 + 0.6) * (1 - smoothstep(0.0, 0.9, Math.abs(x)))
      const sx = x + wig
      const sy = y + drag
      const r = Math.hypot(sx, sy - 0.04)
      const inside = 1 - smoothstep(0.62, 0.655, r)
      const band = (r * 5.4) % 1
      const ringMask = smoothstep(0.0, 0.07, band) * (1 - smoothstep(0.55, 0.64, band))
      const foam = inside * (r < 0.1 ? 1 : ringMask)
      const rimT = smoothstep(0.35, 1.0, rr)
      const crema = [
        128 - 52 * rimT + 10 * (fbm(px / size * 6, py / size * 6, 6, 6, 3, 5) - 0.5),
        74 - 36 * rimT,
        38 - 20 * rimT,
      ]
      const micro = 0.965 + 0.07 * fbm(px / size * 20, py / size * 20, 20, 20, 3, 9)
      const i = (py * size + px) * 4
      const lineMix = inside * (1 - ringMask) * (r < 0.1 ? 0 : 1)
      for (let k = 0; k < 3; k++) {
        const base = crema[k] * (1 - lineMix) + line[k] * lineMix
        d[i + k] = base * (1 - foam) + white[k] * micro * foam
      }
      d[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

/* ---------- neon-ish sign for the back wall ---------- */
function makeSign() {
  const c = canvas(1024, 256)
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, 1024, 256)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 150px "Cormorant Garamond", Georgia, serif'
  ctx.shadowColor = 'rgba(255,150,60,1)'
  ctx.shadowBlur = 28
  ctx.fillStyle = '#ffd8a0'
  ctx.fillText('M O C H A', 512, 118)
  ctx.shadowBlur = 0
  ctx.font = '500 34px "Manrope Variable", system-ui, sans-serif'
  ctx.fillStyle = '#e0a868'
  ctx.fillText('COFFEE  ROASTERS  ·  EST. 2026', 512, 214)
  return c
}

const tick = () => new Promise((r) => setTimeout(r, 16))

export const assets = {}

export async function buildAssets() {
  const steps = [
    ['Seasoning the counter', () => (assets.counter = toTexture(makeWood({ seed: 3 }), { repeat: true }))],
    ['Laying the floor', () => (assets.floor = toTexture(makeWood({ seed: 8, base: [34, 22, 14], light: [92, 60, 36], planks: 6 }), { repeat: true }))],
    ['Glazing the cup', () => (assets.glaze = toTexture(makeGlaze(), { repeat: true }))],
    ['Plastering the walls', () => (assets.plaster = toTexture(makePlaster(), { repeat: true }))],
    ['Practising the heart', () => (assets.latte = toTexture(makeLatteArt(768), { aniso: 4 }))],
    ['Hanging the sign', () => (assets.sign = toTexture(makeSign(), { aniso: 4 }))],
  ]
  // fonts first so the sign renders with the brand typeface
  try {
    await Promise.race([document.fonts.load('600 40px "Cormorant Garamond"'), new Promise((r) => setTimeout(r, 1500))])
  } catch (e) {
    /* font loading is best-effort */
  }
  for (let i = 0; i < steps.length; i++) {
    setLoader({ label: steps[i][0], progress: 0.04 + (i / steps.length) * 0.6 })
    await tick()
    steps[i][1]()
  }
  setLoader({ progress: 0.66, label: 'Lighting the pendants' })
  await tick()
  return assets
}
