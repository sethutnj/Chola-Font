import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

const MOST = 6

/** A picture over the whole screen: two fingers, a wheel or two taps make it larger, one finger moves it */
export default function Zoom({ src, alt, credit, onClose }) {
  const box = useRef(null)
  const picture = useRef(null)
  const at = useRef({ x: 0, y: 0, k: 1 })
  const fingers = useRef(new Map())
  const tap = useRef(null)
  useEffect(() => box.current.showModal(), [])

  const put = (x, y, k) => {
    const { offsetWidth: w, offsetHeight: h } = picture.current
    // Never farther than its own edge
    const hold = (value, side) => Math.min((side * (k - 1)) / 2, Math.max((side * (1 - k)) / 2, value))
    at.current = { x: hold(x, w), y: hold(y, h), k }
    picture.current.style.transform = `translate(${at.current.x}px, ${at.current.y}px) scale(${k})`
  }
  // Larger by so much, while the point under the fingers stays where it is
  const grow = (by, px, py) => {
    const { x, y, k } = at.current
    const next = Math.min(MOST, Math.max(1, k * by))
    const [cx, cy] = [px - window.innerWidth / 2, py - window.innerHeight / 2]
    put(cx - ((cx - x) * next) / k, cy - ((cy - y) * next) / k, next)
  }
  const middle = () => {
    const all = [...fingers.current.values()]
    const [a, b = a] = all
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.hypot(a.x - b.x, a.y - b.y) }
  }
  const down = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (fingers.current.size > 1) tap.current = null
  }
  const move = (event) => {
    if (!fingers.current.has(event.pointerId)) return
    const before = middle()
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const now = middle()
    const { x, y, k } = at.current
    put(x + now.x - before.x, y + now.y - before.y, k)
    if (fingers.current.size === 2 && before.apart > 0) grow(now.apart / before.apart, now.x, now.y)
  }
  const up = (event) => {
    if (!fingers.current.delete(event.pointerId) || event.type !== 'pointerup' || fingers.current.size) return
    const { clientX: x, clientY: y, timeStamp: time } = event
    const last = tap.current
    tap.current = { x, y, time }
    if (!last || time - last.time > 320 || Math.hypot(x - last.x, y - last.y) > 30) return
    tap.current = null
    grow(at.current.k > 1 ? 0 : 2.6, x, y)
  }
  return createPortal(
    <dialog
      ref={box}
      className="map-zoomed"
      aria-label={alt}
      onClose={onClose}
      // Escape closes the picture only, not the inscription under it
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={(event) => grow(Math.exp(-event.deltaY / 400), event.clientX, event.clientY)}>
        <img ref={picture} src={src} alt={alt} draggable={false} onContextMenu={(event) => event.preventDefault()} />
      </div>
      <button type="button" aria-label="மூடுக" onClick={() => box.current.close()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 7l10 10M17 7L7 17" />
        </svg>
      </button>
      <p>படம்: {credit}</p>
    </dialog>,
    document.body,
  )
}
