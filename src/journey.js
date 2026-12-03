import { Track } from './timeline'

/** Nine chapters, exactly the scroll map from the brief. */
export const CHAPTERS = [
  { id: 'shop', n: '01', a: 0.0, b: 0.1, title: 'The café wakes', copy: 'Morning light, warm wood and a quiet counter. Somewhere in here, a mocha begins.' },
  { id: 'bean', n: '02', a: 0.1, b: 0.2, title: 'The bean', copy: 'Slow-roasted single-origin beans, still glossy with their own oil.' },
  { id: 'grind', n: '03', a: 0.2, b: 0.3, title: 'The grind', copy: 'Steel burrs turn whole beans into a fine, fragrant powder — dosed to the gram.' },
  { id: 'pull', n: '04', a: 0.3, b: 0.4, title: 'The pull', copy: 'Tamped level, locked in, and pulled for twenty-eight seconds. Crema, golden and tight.' },
  { id: 'choc', n: '05', a: 0.4, b: 0.5, title: 'The chocolate', copy: 'Dark chocolate, melted low and slow, folded into the espresso.' },
  { id: 'steam', n: '06', a: 0.5, b: 0.6, title: 'The steam', copy: 'Milk stretched to silk — glossy, sweet and just warm enough.' },
  { id: 'blend', n: '07', a: 0.6, b: 0.75, title: 'The blend', copy: 'Milk meets chocolate and espresso in one unbroken pour.' },
  { id: 'art', n: '08', a: 0.75, b: 0.88, title: 'The heart', copy: 'A final pour, a gentle wiggle, one clean pull-through.' },
  { id: 'hero', n: '09', a: 0.88, b: 1.0, title: 'Mocha', copy: 'Espresso. Chocolate. Silk. Made slowly, served warm.' },
]

/**
 * Camera: [t, px,py,pz, lx,ly,lz, fov, bokeh]
 * C1 Hermite through keys → no cuts, no velocity jumps.
 */
const RAW = [
    [0.0, -24, 4.4, 14, 4, 1.4, -3, 42, 2.0],
    [0.05, -14, 3.0, 9.5, 2, 0.8, -1, 40, 2.5],
    [0.095, -3.2, 1.3, 5.2, 0, 0.3, 0.9, 38, 3.0],
    [0.13, -0.9, 0.5, 2.3, 0.2, 0.15, 0.7, 36, 5.0],
    [0.165, 2.8, 0.9, 2.2, 4.5, 1.3, -0.6, 40, 3.0],
    [0.2, 7.0, 6.8, 1.6, 8, 6.6, -2.8, 44, 3.0],
    [0.225, 8.0, 9.2, -2.2, 8, 6.0, -2.8, 46, 3.0],
    [0.245, 8.0, 6.2, -2.8, 8, 4.2, -2.8, 50, 4.0],
    [0.262, 8.0, 4.0, -2.8, 8, 2.8, -2.2, 52, 4.0],
    [0.278, 8.0, 3.2, -2.5, 8, 2.5, -1.5, 52, 3.0],
    [0.292, 8.0, 2.55, -1.6, 8, 1.9, -0.6, 50, 3.0],
    [0.312, 9.8, 2.7, 1.2, 12.0, 1.7, 0.9, 44, 3.5],
    [0.325, 12.6, 2.5, 3.0, 13.4, 1.4, 0.9, 40, 3.5],
    [0.338, 13.2, 2.7, 3.0, 13.4, 1.4, 0.9, 38, 3.5],
    [0.348, 14.8, 2.9, 3.4, 15.6, 1.7, 0.8, 40, 3.0],
    [0.362, 18.6, 2.5, 3.0, 19.5, 1.9, 0.7, 38, 3.5],
    [0.38, 20.7, 2.7, 2.5, 19.5, 1.0, 0.7, 36, 4.5],
    [0.4, 19.9, 3.4, 1.8, 19.5, 0.4, 0.7, 34, 4.5],
    [0.415, 22.8, 2.8, 3.5, 24.0, 0.7, 0.7, 38, 3.0],
    [0.44, 27.0, 2.9, 3.8, 28.4, 0.9, 0.5, 40, 3.0],
    [0.465, 28.9, 3.0, 3.7, 29.9, 1.2, 0.7, 38, 3.5],
    [0.49, 30.9, 3.5, 2.4, 29.9, 0.6, 0.7, 34, 4.0],
    [0.51, 33.5, 2.4, 3.4, 35.3, 1.1, 0.2, 40, 3.0],
    [0.53, 34.4, 3.1, 1.0, 37.0, 0.8, -0.9, 38, 3.5],
    [0.55, 35.9, 3.2, 2.3, 37.0, 0.8, -0.9, 38, 3.5],
    [0.57, 38.1, 3.2, 2.3, 37.0, 0.8, -0.9, 38, 3.5],
    [0.585, 39.6, 3.1, 1.0, 37.0, 0.8, -0.9, 38, 3.5],
    [0.6, 40.4, 2.6, -0.2, 37.5, 1.0, -0.8, 38, 3.5],
    [0.625, 43.6, 2.8, 3.2, 41.6, 1.4, 0.7, 38, 3.5],
    [0.665, 44.0, 2.7, 2.9, 42.0, 1.0, 0.7, 36, 4.0],
    [0.71, 42.9, 3.5, 2.1, 42.0, 0.8, 0.7, 36, 4.5],
    [0.75, 42.0, 4.1, 1.7, 42.0, 0.6, 0.7, 36, 4.5],
    [0.8, 42.0, 4.5, 1.4, 42.0, 0.62, 0.68, 34, 4.5],
    [0.86, 42.0, 5.5, 1.5, 42.0, 0.6, 0.7, 36, 4.0],
    [0.9, 42.0, 7.0, 2.6, 42.0, 0.8, 0.7, 38, 3.0],
    [0.95, 43.2, 3.0, 5.6, 42.1, 0.4, 0.6, 36, 3.0],
    [1.0, 44.2, 2.4, 8.6, 42.3, -0.25, 0.4, 34, 2.5],
]

/**
 * Orientation is carried as continuous yaw/pitch channels (unwrapped across keys) instead of per-frame lookAt,
 * so shots that pass through the vertical (down the grinder) corkscrew smoothly rather than flipping.
 */
const YAW_HOLD = { 0.235: 0.6, 0.245: 1.65 }
function orient(keys) {
  let prev = 0
  return keys.map((k) => {
    const [t, px, py, pz, lx, ly, lz] = k
    const dx = lx - px
    const dy = ly - py
    const dz = lz - pz
    const pitch = Math.asin(dy / (Math.hypot(dx, dy, dz) || 1))
    let yaw = Math.atan2(-dx, -dz)
    if (YAW_HOLD[t] !== undefined) yaw = YAW_HOLD[t]
    else if (Math.hypot(dx, dz) < 0.05) yaw = prev
    while (yaw - prev > Math.PI) yaw -= 2 * Math.PI
    while (yaw - prev < -Math.PI) yaw += 2 * Math.PI
    prev = yaw
    return [...k, yaw, pitch]
  })
}
export const camTrack = new Track(orient(RAW), { k: 1 })

/**
 * Lighting grade per scene: [t, keyR,keyG,keyB, keyI, rimI, exposure, bloom, fog, env]
 * Interpolated continuously — the "lighting crew" re-gels the set as we travel.
 */
export const gradeTrack = new Track(
  [
    [0.0, 1.0, 0.78, 0.5, 1.0, 0.6, 1.0, 0.85, 0.011, 0.85],
    [0.1, 1.0, 0.72, 0.42, 1.15, 0.7, 1.0, 0.8, 0.012, 0.8],
    [0.22, 0.95, 0.82, 0.66, 1.0, 0.9, 0.98, 0.6, 0.018, 0.7],
    [0.3, 1.0, 0.8, 0.62, 1.1, 1.0, 1.0, 0.7, 0.014, 0.75],
    [0.38, 1.0, 0.68, 0.38, 1.25, 1.6, 1.0, 0.85, 0.012, 0.8],
    [0.46, 1.0, 0.58, 0.32, 1.2, 1.3, 0.96, 0.8, 0.012, 0.72],
    [0.56, 1.0, 0.82, 0.62, 1.1, 1.9, 1.02, 0.7, 0.012, 0.85],
    [0.68, 1.0, 0.72, 0.46, 1.2, 1.4, 1.0, 0.75, 0.011, 0.8],
    [0.8, 1.0, 0.86, 0.68, 1.3, 1.0, 1.05, 0.7, 0.009, 0.95],
    [0.95, 1.0, 0.74, 0.46, 1.25, 1.6, 1.04, 1.0, 0.01, 0.9],
    [1.0, 1.0, 0.74, 0.46, 1.25, 1.6, 1.04, 1.05, 0.01, 0.9],
  ],
  { k: 0.8 },
)
