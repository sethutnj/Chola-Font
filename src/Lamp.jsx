import { useState } from 'react'

const KEY = 'madhil-lamp'
const root = document.documentElement

// The visitor's choice is kept for the next visit (storage can be blocked)
let kept = false
try {
  kept = localStorage.getItem(KEY) === 'lit'
} catch {}

function show(lit) {
  if (lit) root.dataset.lamp = ''
  else delete root.dataset.lamp
}

/** The home page and the admin's panel always stay in daylight; the other pages follow the visitor's choice. */
export function lampFor(page) {
  show(kept && page !== 'home' && page !== 'admin')
}

/** Small oil lamp: lighting it turns the site to evening. */
export default function Lamp() {
  const [lit, setLit] = useState(kept)

  function toggle() {
    const next = !lit
    const change = () => show(next)
    kept = next
    setLit(next)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (document.startViewTransition && !still) document.startViewTransition(change)
    else change()
    try {
      localStorage.setItem(KEY, next ? 'lit' : 'out')
    } catch {}
  }

  return (
    <button type="button" className="lamp" aria-label="விளக்கு" aria-pressed={lit} onClick={toggle}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path className="flame" d="M18.500 10.500c-2-1.600-1.700-4 0-7 1.700 3 2 5.400 0 7z" />
        <path d="M2.500 13.500h13.500c2 0 3.800-.4 5-1.300-.5 4.400-4 7-9 7s-8.700-2-9.500-5.700zM8.500 21.500h7" />
      </svg>
    </button>
  )
}
