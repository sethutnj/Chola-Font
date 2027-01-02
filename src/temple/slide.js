import { useEffect, useLayoutEffect, useRef } from 'react'
import { SLACK } from './sheet.js'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A finger drawn across turns to the next part, which comes in from that side; the part follows the finger meanwhile.
 * box: a ref to where the finger may be; what: the part in it; at and count: which one is open, and of how many
 */
export function useSlide(box, { what, at, count, onTurn }) {
  const now = useRef(null)
  now.current = { at, count, onTurn }
  const part = () => box.current?.querySelector(what)

  // Turned by a finger or by its button, the new part comes in from the side it lies on
  const before = useRef(at)
  useLayoutEffect(() => {
    const way = Math.sign(at - before.current)
    before.current = at
    if (way && !calm())
      part()?.animate([{ transform: `translate3d(${way * 34}%, 0, 0)`, opacity: 0 }, { transform: 'none', opacity: 1 }], {
        duration: 240,
        easing: 'cubic-bezier(0.2, 0.8, 0.25, 1)',
      })
  }, [at])

  useEffect(() => {
    const el = box.current
    let drag = null
    const back = () => {
      const moving = part()
      if (!moving) return
      moving.style.transition = 'transform 0.22s ease, opacity 0.22s'
      moving.style.transform = moving.style.opacity = ''
    }
    const start = ({ touches, target }) => {
      if (drag?.on) back()
      const [{ clientX: x, clientY: y }] = touches
      // The phone's own swipe back begins at the edge; and a row that itself goes sideways is left alone
      const free = touches.length === 1 && x > 24 && x < window.innerWidth - 24 && !target.closest('.map-chips, .map-eras, .map-foot, .map-menu')
      drag = free ? { x, y, last: [] } : null
    }
    const move = (event) => {
      if (!drag) return
      const { clientX: x, clientY: y } = event.touches[0]
      if (!drag.on) {
        const [across, along] = [Math.abs(x - drag.x), Math.abs(y - drag.y)]
        if (Math.hypot(across, along) < SLACK) return
        if (across <= along) return (drag = null)
        Object.assign(drag, { on: true, from: x, wide: el.clientWidth })
      }
      if (event.cancelable) event.preventDefault()
      const { at, count } = now.current
      const by = x - drag.from
      const next = at + (by < 0 ? 1 : -1)
      // At the first and the last it gives way only a little
      const shift = next >= 0 && next < count ? by : by / 5
      const moving = part()
      moving.style.transition = 'none'
      moving.style.transform = `translate3d(${shift}px, 0, 0)`
      moving.style.opacity = Math.max(0.25, 1 - Math.abs(shift) / drag.wide)
      drag.last = [...drag.last.filter(([t]) => event.timeStamp - t < 90), [event.timeStamp, x]]
    }
    const end = (event) => {
      const d = drag
      drag = null
      if (!d?.on) return
      const [first, last] = [d.last[0], d.last.at(-1)]
      const speed = event.timeStamp - last[0] < 90 && last[0] > first[0] ? (last[1] - first[1]) / (last[0] - first[0]) : 0
      const by = last[1] - d.x
      const { at, count, onTurn } = now.current
      const next = at + (by < 0 ? 1 : -1)
      // Far enough, or fast enough the same way
      const goes = event.type === 'touchend' && (speed * by > 0 && Math.abs(speed) > 0.3 ? Math.abs(by) > 24 : Math.abs(by) > Math.min(110, d.wide * 0.25))
      if (!goes || next < 0 || next >= count) return back()
      const moving = part()
      moving.style.transition = moving.style.transform = moving.style.opacity = ''
      onTurn(next)
    }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
    }
  }, [])
}
