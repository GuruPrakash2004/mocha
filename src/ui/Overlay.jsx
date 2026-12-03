import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { CHAPTERS } from '../journey'
import { state } from '../state'
import { clamp, sseg } from '../timeline'
import { glideTo, glideToMenu, journeyEnd } from '../scroll'
import { audioState, onSoundChange, setSound, wantsSound } from '../audio/audio'
import { HOTSPOTS } from '../hotspots'
import Menu from './Menu'

gsap.registerPlugin(SplitText)

const CAPS = CHAPTERS.slice(0, 8)

export default function Overlay() {
  const root = useRef()
  const [sound, setSoundOn] = useState(false)
  const [open, setOpen] = useState(null)

  useEffect(() => onSoundChange(setSoundOn), [])
  // honour a remembered "on" preference after the first user gesture (autoplay policy)
  useEffect(() => {
    if (!wantsSound()) return
    const go = () => { setSound(true); off() }
    const off = () => ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((e) => window.removeEventListener(e, go))
    ;['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((e) => window.addEventListener(e, go, { once: true, passive: true }))
    return off
  }, [])

  useEffect(() => {
    const r = root.current
    const caps = [...r.querySelectorAll('.cap')]
    const splits = caps.map((c) => SplitText.create(c.querySelector('.cap__t'), { type: 'chars', charsClass: 'ch' }))
    const heroSplit = SplitText.create(r.querySelector('.hero__mark'), { type: 'chars', charsClass: 'ch' })
    const rail = r.querySelector('.rail__fill')
    const ticks = [...r.querySelectorAll('.rail__tick')]
    const count = r.querySelector('.hud__count')
    const name = r.querySelector('.hud__name')
    const hero = r.querySelector('.hero')
    const cue = r.querySelector('.cue')
    const skip = r.querySelector('.skip')
    const top = r.querySelector('.totop')
    const hs = r.querySelector('.hotspots')
    const last = caps.map(() => ({ fi: -1, fo: -1 }))
    let lastIdx = -1
    let endY = journeyEnd()
    const onResize = () => (endY = journeyEnd())
    window.addEventListener('resize', onResize)
    const refresh = setTimeout(onResize, 800)

    const tick = () => {
      const p = state.p
      state.over = clamp((scrollY - endY) / (innerHeight * 0.55))
      const over = state.over
      rail.style.transform = `scaleY(${p.toFixed(4)})`
      r.style.setProperty('--over', over.toFixed(3))

      let idx = CHAPTERS.findIndex((c) => p >= c.a && p < c.b)
      if (idx < 0) idx = p >= 1 ? CHAPTERS.length - 1 : 0
      if (idx !== lastIdx) {
        lastIdx = idx
        count.textContent = `${CHAPTERS[idx].n} / ${String(CHAPTERS.length).padStart(2, '0')}`
        name.textContent = CHAPTERS[idx].title
        ticks.forEach((t, i) => t.classList.toggle('is-on', i <= idx))
      }

      caps.forEach((el, i) => {
        const ch = CHAPTERS[i]
        const t = (p - ch.a) / (ch.b - ch.a)
        const fi = i === 0 ? 1 : sseg(t, 0.04, 0.22)
        const fo = sseg(t, 0.8, 0.97)
        const L = last[i]
        if (Math.abs(fi - L.fi) < 0.002 && Math.abs(fo - L.fo) < 0.002) return
        L.fi = fi
        L.fo = fo
        const v = fi * (1 - fo)
        el.style.opacity = v.toFixed(3)
        el.style.visibility = v > 0.003 ? 'visible' : 'hidden'
        el.style.transform = `translate3d(0, ${((1 - fi) * 28 - fo * 18).toFixed(1)}px, 0)`
        const chars = splits[i].chars
        const n = chars.length
        for (let k = 0; k < n; k++) {
          const q = clamp(fi * 1.7 - (k / n) * 0.7)
          chars[k].style.opacity = q.toFixed(3)
          chars[k].style.transform = `translate3d(0, ${((1 - q) * 0.55).toFixed(3)}em, 0)`
        }
      })

      // hero / brand reveal
      const hv = sseg(p, 0.925, 0.99) * (1 - over)
      hero.style.opacity = hv.toFixed(3)
      hero.style.visibility = hv > 0.003 ? 'visible' : 'hidden'
      hero.style.pointerEvents = hv > 0.6 ? 'auto' : 'none'
      const hc = heroSplit.chars
      for (let k = 0; k < hc.length; k++) {
        const q = clamp(sseg(p, 0.935, 0.985) * 1.8 - (k / hc.length) * 0.8)
        hc[k].style.opacity = q.toFixed(3)
        hc[k].style.transform = `translate3d(0, ${((1 - q) * 0.4).toFixed(3)}em, 0)`
        hc[k].style.letterSpacing = ''
      }
      hs.style.visibility = hv > 0.003 ? 'visible' : 'hidden'

      cue.style.opacity = (1 - sseg(p, 0, 0.025)).toFixed(3)
      const sv = 1 - sseg(p, 0.07, 0.095)
      skip.style.opacity = sv.toFixed(3)
      skip.style.pointerEvents = sv > 0.5 ? 'auto' : 'none'
      const tv = sseg(p, 0.35, 0.5) * (1 - over) * (1 - hv)
      top.style.opacity = tv.toFixed(3)
      top.style.pointerEvents = tv > 0.5 ? 'auto' : 'none'
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener('resize', onResize)
      clearTimeout(refresh)
      splits.forEach((s) => s.revert())
      heroSplit.revert()
    }
  }, [])

  return (
    <div ref={root} className="ui">
      <header className="hud">
        <a className="hud__brand" href="#top" onClick={(e) => { e.preventDefault(); glideTo(0, 5) }} aria-label="MOCHA — back to the beginning">MOCHA</a>
        <div className="hud__mid" aria-live="polite">
          <span className="hud__count">01 / 09</span>
          <span className="hud__name">The café wakes</span>
        </div>
        <div className="hud__right">
          <button className="skip" onClick={() => glideTo(0.1, 3.2)} aria-label="Skip the intro">Skip intro <i aria-hidden>→</i></button>
          <button className={'snd' + (sound ? ' is-on' : '')} aria-pressed={sound} onClick={() => setSound(!audioState.on)} aria-label={sound ? 'Mute sound' : 'Turn sound on'}>
            <span className="snd__eq" aria-hidden><b /><b /><b /><b /></span>
            <span className="snd__t">{sound ? 'Sound on' : 'Sound off'}</span>
          </button>
        </div>
      </header>

      <nav className="rail" aria-label="Journey progress">
        <div className="rail__line"><div className="rail__fill" /></div>
        {CHAPTERS.map((c, i) => (
          <button key={c.id} className="rail__tick" style={{ top: `${((c.a + (c.b - c.a) * 0.5) * 100).toFixed(2)}%` }} onClick={() => glideTo(c.a + 0.004, 2.6)} aria-label={`Go to ${c.title}`}>
            <span>{c.title}</span>
          </button>
        ))}
      </nav>

      <div className="caps">
        {CAPS.map((c) => (
          <article key={c.id} className="cap" style={{ opacity: 0, visibility: 'hidden' }}>
            <span className="cap__n">{c.n}</span>
            <h2 className="cap__t">{c.title}</h2>
            <p className="cap__p">{c.copy}</p>
          </article>
        ))}
      </div>

      <section className="hero" style={{ opacity: 0, visibility: 'hidden' }} aria-label="MOCHA">
        <p className="hero__eyebrow">Made slowly. Served warm.</p>
        <h1 className="hero__mark">MOCHA</h1>
        <p className="hero__tag">Espresso · dark chocolate · silk milk</p>
        <div className="hero__cta">
          <button className="btn btn--solid" onClick={glideToMenu}>Order now</button>
          <button className="btn" onClick={() => glideTo(0, 7)}>Replay the journey</button>
        </div>
        <p className="hero__hint">Drag to turn the cup · tap the dots</p>
      </section>

      <div className="hotspots" style={{ visibility: 'hidden' }}>
        {HOTSPOTS.map((h) => (
          <div key={h.id} className={'hs' + (open === h.id ? ' is-open' : '')} data-hs={h.id} style={{ opacity: 0 }}>
            <button className="hs__dot" aria-expanded={open === h.id} aria-label={h.title} onClick={() => setOpen(open === h.id ? null : h.id)} onMouseEnter={() => setOpen(h.id)} onMouseLeave={() => setOpen(null)} onFocus={() => setOpen(h.id)} onBlur={() => setOpen(null)} />
            <div className="hs__card" role="status">
              <strong>{h.title}</strong>
              <span>{h.copy}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="cue" aria-hidden><span>Scroll</span><i /></div>
      <button className="totop" onClick={() => glideTo(0, 7)} aria-label="Return to the beginning">↑ <span>Back to start</span></button>

      <div id="scroll-space" />
      <Menu />
    </div>
  )
}
