import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { state } from '../state'
import { glideTo } from '../scroll'

const ITEMS = [
  { id: 'mocha', name: 'The Signature Mocha', note: 'Double espresso, dark chocolate, silk-steamed milk, heart pour.', price: 6.5, tag: 'Signature' },
  { id: 'white', name: 'White Chocolate Mocha', note: 'Vanilla-bean white chocolate, single-origin shot, light foam.', price: 6.8 },
  { id: 'iced', name: 'Iced Mocha', note: 'Cold-poured over clear ice, chocolate swirled to the bottom.', price: 6.0 },
  { id: 'esp', name: 'Double Espresso', note: 'Twenty-eight seconds. Golden crema. Nothing else.', price: 3.4 },
  { id: 'flat', name: 'Flat White', note: 'Ristretto base, velvet microfoam, a thin white ring.', price: 4.6 },
  { id: 'cort', name: 'Cortado', note: 'Equal parts espresso and warm milk in a small glass.', price: 4.2 },
  { id: 'dc', name: 'Drinking Chocolate', note: '70% dark, melted not powdered, finished with sea salt.', price: 5.2 },
  { id: 'cro', name: 'Almond Croissant', note: 'Twice-baked, frangipane centre, toasted flaked almonds.', price: 4.4 },
]
const money = (n) => '$' + n.toFixed(2)
const PICKUPS = ['As soon as possible', 'In 15 minutes', 'In 30 minutes', 'In 45 minutes']

export default function Menu() {
  const root = useRef()
  const [cart, setCart] = useState({})
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [pickup, setPickup] = useState(0)
  const [placed, setPlaced] = useState(null)

  const lines = useMemo(() => ITEMS.filter((i) => cart[i.id]).map((i) => ({ ...i, qty: cart[i.id] })), [cart])
  const count = lines.reduce((a, l) => a + l.qty, 0)
  const total = lines.reduce((a, l) => a + l.qty * l.price, 0)
  const add = (id, d = 1) => setCart((c) => { const q = (c[id] || 0) + d; const n = { ...c }; if (q <= 0) delete n[id]; else n[id] = q; return n })

  useLayoutEffect(() => {
    if (state.reduced) return
    const ctx = gsap.context(() => {
      gsap.set('.m-card', { opacity: 0, y: 48 })
      gsap.set('.m-reveal', { opacity: 0, y: 30 })
      ScrollTrigger.batch('.m-card', { start: 'top 90%', once: true, onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out' }) })
      ScrollTrigger.batch('.m-reveal', { start: 'top 92%', once: true, onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, duration: 1, stagger: 0.12, ease: 'power3.out' }) })
    }, root)
    return () => ctx.revert()
  }, [])

  const place = (e) => {
    e.preventDefault()
    if (!count) return
    setPlaced({ no: 'M-' + String(Math.floor(100 + Math.random() * 900)), name: name.trim() || 'Guest', lines, total, when: PICKUPS[pickup] })
    setCart({})
    setOpen(false)
  }

  return (
    <section id="menu" className="menu" ref={root} aria-label="Menu and ordering">
      <div className="menu__in">
        <p className="m-reveal eyebrow">Order ahead</p>
        <h2 className="m-reveal menu__h">The menu</h2>
        <p className="m-reveal menu__lead">Everything you just watched, made to order. Choose your cup and we will have it on the counter, warm.</p>

        {placed && (
          <div className="receipt" role="status">
            <p className="eyebrow">Order {placed.no} received</p>
            <h3>Thank you, {placed.name}.</h3>
            <p>Pickup: {placed.when}. {placed.lines.map((l) => `${l.qty}× ${l.name}`).join(' · ')} — {money(placed.total)}</p>
            <p className="receipt__note">Demo checkout: this page has no payment or server, so nothing was charged or sent.</p>
            <button className="btn" onClick={() => setPlaced(null)}>Order something else</button>
          </div>
        )}

        <div className="menu__grid">
          {ITEMS.map((it) => (
            <article key={it.id} className={'m-card' + (it.tag ? ' is-feature' : '')}>
              {it.tag && <span className="m-card__tag">{it.tag}</span>}
              <h3>{it.name}</h3>
              <p>{it.note}</p>
              <div className="m-card__row">
                <span className="m-card__price">{money(it.price)}</span>
                {cart[it.id] ? (
                  <span className="qty" role="group" aria-label={`${it.name} quantity`}>
                    <button onClick={() => add(it.id, -1)} aria-label="Remove one">−</button>
                    <output>{cart[it.id]}</output>
                    <button onClick={() => add(it.id, 1)} aria-label="Add one">+</button>
                  </span>
                ) : (
                  <button className="btn btn--sm" onClick={() => add(it.id)}>Add</button>
                )}
              </div>
            </article>
          ))}
        </div>

        <footer className="menu__foot m-reveal">
          <span className="menu__brand">MOCHA</span>
          <span>Coffee roasters · Open daily 7–5</span>
          <button className="btn btn--sm" onClick={() => glideTo(0, 8)}>↑ Return to the beginning</button>
        </footer>
      </div>

      <div className={'cart' + (count ? ' has-items' : '')}>
        <button className="cart__pill" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="cart-panel">
          <span>Your order</span><b>{count}</b><span>{money(total)}</span>
        </button>
        {open && (
          <form id="cart-panel" className="cart__panel" onSubmit={place}>
            <ul>
              {lines.map((l) => (
                <li key={l.id}><span>{l.qty}× {l.name}</span><span>{money(l.qty * l.price)}</span></li>
              ))}
            </ul>
            <label>Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="For the cup" autoComplete="given-name" /></label>
            <label>Pickup<select value={pickup} onChange={(e) => setPickup(+e.target.value)}>{PICKUPS.map((p, i) => <option key={p} value={i}>{p}</option>)}</select></label>
            <button className="btn btn--solid" type="submit">Place order · {money(total)}</button>
            <small>Demo checkout — no payment is taken.</small>
          </form>
        )}
      </div>
    </section>
  )
}
