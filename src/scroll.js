import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { state } from './state'

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin)

/**
 * GSAP owns the scroll → progress mapping. `scrub` gives cinematic catch-up (no per-frame React work);
 * every scene is a pure function of state.p, so scrolling backwards plays everything in reverse.
 */
export function setupScroll() {
  const dbg = new URLSearchParams(location.search).get('p')
  if (dbg !== null) {
    state.lock = true
    state.p = state.raw = parseFloat(dbg)
  }
  const tween = gsap.to(state, {
    p: 1,
    ease: 'none',
    paused: state.lock,
    scrollTrigger: {
      trigger: '#scroll-space',
      start: 'top top',
      end: 'bottom bottom',
      scrub: state.reduced ? true : 0.9,
      onUpdate: (self) => {
        state.raw = self.progress
      },
    },
  })
  window.__mocha = {
    state,
    setP(p) {
      state.lock = true
      tween.scrollTrigger?.disable?.(false)
      state.p = state.raw = p
    },
  }
  return () => {
    tween.scrollTrigger?.kill()
    tween.kill()
  }
}

/** Glide the camera to a progress value along the same path (never a cut). */
export function journeyEnd() {
  const sp = document.getElementById('scroll-space')
  return (sp ? sp.offsetHeight : document.documentElement.scrollHeight) - innerHeight
}
export function glideTo(p, duration = 3.2) {
  gsap.to(window, { scrollTo: { y: p * journeyEnd(), autoKill: true }, duration: state.reduced ? 0.01 : duration, ease: 'power2.inOut', overwrite: true })
}
export function glideToMenu() {
  gsap.to(window, { scrollTo: { y: '#menu', offsetY: 0, autoKill: true }, duration: state.reduced ? 0.01 : 1.6, ease: 'power3.inOut', overwrite: true })
}
