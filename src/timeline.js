export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const seg = (p, a, b) => clamp((p - a) / (b - a))
export const smooth = (t) => t * t * (3 - 2 * t)
export const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10)
export const sseg = (p, a, b) => smooth(seg(p, a, b))
export const lerp = (a, b, t) => a + (b - a) * t
/** 0→1→0 window with soft edges */
export const win = (p, a, b, f = 0.02) => sseg(p, a, a + f) * (1 - sseg(p, b - f, b))

/**
 * C1 (velocity-continuous) path through keyframes with non-uniform times.
 * frames: [[t, v0, v1, ...], ...]  — evaluates every component.
 * Hold a value by repeating it in consecutive frames.
 */
export class Track {
  constructor(frames, { k = 1, zeroEnds = true } = {}) {
    this.n = frames.length
    this.dim = frames[0].length - 1
    this.t = frames.map((f) => f[0])
    this.v = frames.map((f) => f.slice(1))
    this.m = this.v.map((v, i) => {
      const out = new Array(this.dim).fill(0)
      if (zeroEnds && (i === 0 || i === this.n - 1)) return out
      const a = Math.max(0, i - 1)
      const b = Math.min(this.n - 1, i + 1)
      const dt = this.t[b] - this.t[a] || 1
      for (let d = 0; d < this.dim; d++) out[d] = (k * (this.v[b][d] - this.v[a][d])) / dt
      return out
    })
    this._i = 0
  }
  eval(p, out = new Array(this.dim)) {
    const { t, v, m, n } = this
    if (p <= t[0]) return this._set(out, v[0])
    if (p >= t[n - 1]) return this._set(out, v[n - 1])
    let i = this._i
    if (!(t[i] <= p && p < t[i + 1])) {
      i = 0
      while (i < n - 2 && p >= t[i + 1]) i++
      this._i = i
    }
    const h = t[i + 1] - t[i]
    const s = (p - t[i]) / h
    const s2 = s * s
    const s3 = s2 * s
    const h00 = 2 * s3 - 3 * s2 + 1
    const h10 = s3 - 2 * s2 + s
    const h01 = -2 * s3 + 3 * s2
    const h11 = s3 - s2
    for (let d = 0; d < this.dim; d++) {
      out[d] = h00 * v[i][d] + h10 * h * m[i][d] + h01 * v[i + 1][d] + h11 * h * m[i + 1][d]
    }
    return out
  }
  _set(out, v) {
    for (let d = 0; d < this.dim; d++) out[d] = v[d]
    return out
  }
}

/** Piecewise smoothstep scalar: keys [[t, v], ...] (stop-and-go, good for 0→1 style channels) */
export function keys(p, frames) {
  if (p <= frames[0][0]) return frames[0][1]
  const last = frames[frames.length - 1]
  if (p >= last[0]) return last[1]
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i]
    const b = frames[i + 1]
    if (p >= a[0] && p < b[0]) return lerp(a[1], b[1], smooth((p - a[0]) / (b[0] - a[0])))
  }
  return last[1]
}

/** Deterministic PRNG so the scene is identical every load */
export function rng(seed = 1) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
