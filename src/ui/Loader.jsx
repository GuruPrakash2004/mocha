import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { loader, subscribeLoader } from '../state'

export default function Loader() {
  const root = useRef()
  const bar = useRef()
  const pct = useRef()
  const label = useRef()
  const shown = useRef(0)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    let lastPct = ''
    let lastLabel = ''
    const render = () => {
      const target = loader.progress
      shown.current += (target - shown.current) * 0.12
      if (Math.abs(target - shown.current) < 0.002) shown.current = target
      if (bar.current) bar.current.style.transform = `scaleX(${shown.current})`
      const pv = String(Math.round(shown.current * 100)).padStart(2, '0')
      if (pct.current && pv !== lastPct) pct.current.textContent = lastPct = pv
      if (label.current && loader.label !== lastLabel) label.current.textContent = lastLabel = loader.label
      if (loader.done && shown.current >= 0.999 && root.current && !root.current.dataset.out) {
        root.current.dataset.out = '1'
        gsap.to(root.current, { opacity: 0, duration: 1.1, delay: 0.25, ease: 'power2.out', onComplete: () => { gsap.ticker.remove(render); setGone(true) } })
        setTimeout(() => document.body.classList.add('ready'), 500)
      }
    }
    gsap.ticker.add(render)
    return () => gsap.ticker.remove(render)
  }, [])

  if (gone) return null
  return (
    <div className="loader" ref={root} role="status" aria-live="polite">
      <div className="loader__mark">MOCHA</div>
      <div className="loader__sub">From bean to brim</div>
      <div className="loader__bar"><i ref={bar} /></div>
      <div className="loader__meta"><span ref={label}>Warming the machine</span><span ref={pct}>00</span></div>
    </div>
  )
}
