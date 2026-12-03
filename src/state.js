import { Vector3 } from 'three'

const mq = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null
const coarse = typeof matchMedia !== 'undefined' ? matchMedia('(pointer: coarse)').matches : false

/** Mutable single source of truth. Never put per-frame values in React state. */
export const state = {
  p: 0, // smoothed scroll progress 0..1 (driven by GSAP ScrollTrigger scrub)
  raw: 0, // raw scroll progress
  lock: false, // debug: bypass ScrollTrigger
  reduced: !!mq?.matches,
  mobile: coarse || (typeof innerWidth !== 'undefined' && innerWidth < 820),
  pointer: { x: 0, nx: 0, dragYaw: 0, target: 0 },
  over: 0, // 0..1 how far the page has scrolled past the journey into the menu
  ready: false,
}
mq?.addEventListener?.('change', (e) => (state.reduced = e.matches))

/** Where the camera is looking — DOF autofocus + key light follow this. */
export const focus = new Vector3()
export const camPos = new Vector3()

/* tiny pub/sub for the loader (DOM only, low frequency) */
const subs = new Set()
export const loader = { progress: 0, label: 'Warming the machine', done: false }
export const subscribeLoader = (fn) => (subs.add(fn), () => subs.delete(fn))
export const setLoader = (patch) => {
  Object.assign(loader, patch)
  subs.forEach((f) => f(loader))
}
