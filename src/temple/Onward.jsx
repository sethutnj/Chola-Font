import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { bigYear } from '../details.js'
import { Badge } from './Picture.jsx'
import { SLACK } from './sheet.js'

const LABELS = { king: 'மன்னர்', temple: 'கோவில்', all: 'அனைத்தும்' }
// So many at first, the rest when asked for
const FEW = 6

/**
 * A bar at the foot of the reading: arrows to the one before and the one after, and above it, when tapped or drawn up,
 * the list of all others to go to: those of the same king, of the same temple, or all.
 * lists: { king, temple, all }, each with this one in it; by: the one of them that is followed; pictures: what stands before each name
 */
export default function Onward({ place, lists, by, pictures, onBy, onGo }) {
  const [whole, setWhole] = useState(false)
  const [open, setOpen] = useState(false)
  const nav = useRef(null)
  const body = useRef(null)
  const others = Object.fromEntries(Object.keys(LABELS).map((name) => [name, lists[name].filter(({ id }) => id !== place.id)]))
  const names = Object.keys(LABELS).filter((name) => others[name].length)
  const now = names.includes(by) ? by : names[0]
  const some = names.length > 0

  // As high as the list is, but the top of the reading stays in sight
  const high = () => {
    const room = nav.current.offsetParent?.clientHeight ?? window.innerHeight
    return Math.max(0, Math.min(body.current.firstElementChild.offsetHeight, room * 0.78 - nav.current.firstElementChild.offsetHeight))
  }
  useLayoutEffect(() => {
    if (!some) return
    const fit = () => (body.current.style.height = `${open ? high() : 0}px`)
    fit()
    if (!open) body.current.scrollTop = 0
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [some, open, now, whole, place.id])

  // It follows the finger, and then goes the way it was drawn
  const isOpen = useRef(open)
  isOpen.current = open
  useEffect(() => {
    const el = nav.current
    if (!el) return
    let drag = null
    const start = ({ touches }) => {
      drag = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY, last: [] } : null
    }
    const move = (event) => {
      if (!drag) return
      const [{ clientX: x, clientY: y }] = event.touches
      const by = y - drag.y
      if (!drag.on) {
        if (Math.hypot(x - drag.x, by) < SLACK) return
        // In the list a finger first scrolls; only from its top it is drawn down
        const scrolls = body.current.contains(event.target) && (by < 0 || body.current.scrollTop > 0)
        if (scrolls || Math.abs(x - drag.x) > Math.abs(by)) return (drag = null)
        Object.assign(drag, { on: true, from: y, height: body.current.offsetHeight, most: high() })
        el.classList.add('is-drawn')
      }
      if (event.cancelable) event.preventDefault()
      body.current.style.height = `${Math.max(0, Math.min(drag.most, drag.height + drag.from - y))}px`
      drag.last = [...drag.last.filter(([t]) => event.timeStamp - t < 90), [event.timeStamp, y]]
    }
    const end = (event) => {
      const d = drag
      drag = null
      if (!d?.on) return
      el.classList.remove('is-drawn')
      const [first, last] = [d.last[0], d.last.at(-1)]
      const speed = last[0] > first[0] && event.timeStamp - last[0] < 90 ? (last[1] - first[1]) / (last[0] - first[0]) : 0
      const height = body.current.offsetHeight
      const goes = event.type !== 'touchend' ? isOpen.current : Math.abs(speed) > 0.3 ? speed < 0 : height > d.most * (isOpen.current ? 0.7 : 0.3)
      body.current.style.height = `${goes ? d.most : 0}px`
      setOpen(goes)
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
  }, [some])

  if (!some) return null
  const list = others[now]
  const told = ({ more = {}, where }) => [now === 'king' ? where : more.king || where, bigYear(more)].filter(Boolean).join(' · ')
  const go = (other) => {
    setOpen(false)
    onGo(other, now)
  }
  const at = lists[now].findIndex(({ id }) => id === place.id)
  const arrow = (way, label) => {
    const other = lists[now][at + way]
    return (
      <button type="button" aria-label={other ? `${label}: ${other.name}` : label} disabled={!other} onClick={() => go(other)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={way < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
        </svg>
      </button>
    )
  }
  return (
    <div className={`map-foot${open ? ' is-open' : ''}`}>
      <div className="map-dull" onClick={() => setOpen(false)} />
      <nav
        className="map-onward"
        ref={nav}
        aria-label="மற்ற கல்வெட்டுகள்"
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !open) return
          event.stopPropagation()
          setOpen(false)
          nav.current.querySelector('.map-draw').focus()
        }}
      >
        <header>
          <button type="button" className="map-draw" aria-expanded={open} onClick={() => setOpen(!open)}>
            மற்ற கல்வெட்டுகள்
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 15l7-7 7 7" />
            </svg>
          </button>
          {arrow(-1, 'முந்தைய கல்வெட்டு')}
          <small>
            {at + 1} / {lists[now].length}
          </small>
          {arrow(1, 'அடுத்த கல்வெட்டு')}
        </header>
        <div className="map-others" ref={body} inert={!open}>
          <div>
            <div className="map-by-what">
              {names.map((name) => (
                <button key={name} type="button" aria-pressed={name === now} onClick={() => onBy(name)}>
                  {LABELS[name]} <small>{others[name].length}</small>
                </button>
              ))}
            </div>
            <ul>
              {list.slice(0, whole ? undefined : FEW).map((other) => (
                <li key={other.id}>
                  <button type="button" onClick={() => go(other)}>
                    <Badge {...pictures(other)} />
                    <span>
                      <strong>{other.name}</strong>
                      {told(other) && <small>{told(other)}</small>}
                    </span>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
            {!whole && list.length > FEW && (
              <button type="button" className="map-rest" onClick={() => setWhole(true)}>
                மேலும் {list.length - FEW} காண்க
              </button>
            )}
          </div>
        </div>
      </nav>
    </div>
  )
}
