import { useEffect, useLayoutEffect, useRef, useState } from 'react'

// A small map of our own. Only its background comes from elsewhere: the squares of OpenStreetMap,
// asked for with the site's address alone, as their rules want. The marks and the phone's place are drawn here.
const SQUARE = 256
const FAR = 3
const NEAR = 21
const LAST = 19 // the closest squares there are; closer than that they are enlarged
const square = (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`

// The whole world as one square from 0 to 1
const flat = ([lat, lon]) => {
  const s = Math.sin((lat * Math.PI) / 180)
  return [lon / 360 + 0.5, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)]
}
const within = (v, low, high) => Math.min(high, Math.max(low, v))

/** The view that shows all these places */
export function around(places, [w, h], close = 18) {
  const all = places.map(flat)
  const [left, right] = [Math.min(...all.map(([x]) => x)), Math.max(...all.map(([x]) => x))]
  const [top, foot] = [Math.min(...all.map(([, y]) => y)), Math.max(...all.map(([, y]) => y))]
  const room = Math.min((w * 0.56) / Math.max(right - left, 1e-9), (h * 0.6) / Math.max(foot - top, 1e-9))
  return { x: (left + right) / 2, y: (top + foot) / 2, z: within(Math.log2(room / SQUARE), FAR, close) }
}

/**
 * marks: [{ id, name, at }]; here: { at, off } of the phone, if known; found: { name, at } searched for.
 * show: { places, close, key }: the places to bring into view whenever its key changes
 */
export default function LiveMap({ marks, here, found, chosen, show, onChoose, children }) {
  const box = useRef(null)
  const [size, setSize] = useState(null)
  const [view, setView] = useState(null)
  const [missing, setMissing] = useState(false)
  useLayoutEffect(() => {
    const measure = () => setSize([box.current.clientWidth, box.current.clientHeight])
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [])
  const ready = Boolean(size?.[0] && size[1])
  useLayoutEffect(() => {
    if (ready) setView(around(show.places, size, show.close))
  }, [ready, show.key])

  // Moves by points on the screen, and closer or farther around one of them
  const move = (dx, dy, by = 0, px = 0, py = 0) =>
    setView((v) => {
      if (!v) return v
      const z = within(v.z + by, FAR, NEAR)
      const before = SQUARE * 2 ** v.z
      const after = SQUARE * 2 ** z
      return {
        z,
        x: (((v.x + px / before - (px + dx) / after) % 1) + 1) % 1,
        y: within(v.y + py / before - (py + dy) / after, 0.02, 0.98),
      }
    })

  const fingers = useRef(new Map())
  const moved = useRef(false)
  const spot = (event) => {
    const all = box.current.getBoundingClientRect()
    return [event.clientX - all.left - all.width / 2, event.clientY - all.top - all.height / 2]
  }
  const down = (event) => {
    if (event.button) return
    if (!fingers.current.size) moved.current = false
    fingers.current.set(event.pointerId, spot(event))
  }
  const drag = (event) => {
    const was = fingers.current.get(event.pointerId)
    if (!was) return
    const now = spot(event)
    // A finger is never quite still: a mark may still be tapped
    if (!moved.current && fingers.current.size === 1 && Math.hypot(now[0] - was[0], now[1] - was[1]) < 6) return
    moved.current = true
    if (!box.current.hasPointerCapture(event.pointerId)) box.current.setPointerCapture(event.pointerId)
    const other = [...fingers.current].find(([id]) => id !== event.pointerId)?.[1]
    fingers.current.set(event.pointerId, now)
    if (!other) return move(now[0] - was[0], now[1] - was[1])
    const apart = (p) => Math.max(20, Math.hypot(p[0] - other[0], p[1] - other[1]))
    const [ox, oy] = [(was[0] + other[0]) / 2, (was[1] + other[1]) / 2]
    move((now[0] - was[0]) / 2, (now[1] - was[1]) / 2, Math.log2(apart(now) / apart(was)), ox, oy)
  }
  const up = (event) => fingers.current.delete(event.pointerId)
  // The page must not zoom or scroll with the map, which only a listener of this kind can stop
  useEffect(() => {
    const el = box.current
    const wheel = (event) => {
      event.preventDefault()
      const [x, y] = spot(event)
      move(0, 0, within(-event.deltaY * (event.deltaMode ? 0.05 : 0.004), -1, 1), x, y)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  const key = (event) => {
    if (event.target !== box.current) return
    const step = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80], '+': [0, 0, 1], '=': [0, 0, 1], '-': [0, 0, -1] }[event.key]
    if (!step) return
    event.preventDefault()
    move(...step)
  }

  const [w, h] = size ?? [0, 0]
  const world = view ? SQUARE * 2 ** view.z : 0
  const at = (place) => {
    const [x, y] = flat(place)
    // The nearer way round the world
    const dx = ((((x - view.x + 0.5) % 1) + 1) % 1) - 0.5
    return [w / 2 + dx * world, h / 2 + (y - view.y) * world]
  }
  const squares = []
  if (view && ready) {
    const z = within(Math.round(view.z), 0, LAST)
    const many = 2 ** z
    const side = world / many
    const [left, top] = [view.x * world - w / 2, view.y * world - h / 2]
    for (let y = Math.max(0, Math.floor(top / side)); y <= Math.min(many - 1, Math.floor((top + h) / side)); y++) {
      for (let x = Math.floor(left / side); x <= Math.floor((left + w) / side); x++) {
        squares.push({ z, x: ((x % many) + many) % many, y, key: `${z}/${x}/${y}`, left: x * side - left, top: y * side - top, side })
      }
    }
  }
  const put = ([left, top]) => ({ transform: `translate(${left}px, ${top}px)` })
  // How wide the phone's doubt is, on this map
  const doubt = here && view ? (here.off / (40075017 * Math.cos((here.at[0] * Math.PI) / 180))) * world : 0

  return (
    <div className="map">
      <div
        className="map-field"
        ref={box}
        tabIndex={0}
        role="group"
        aria-label="கல்வெட்டு வரைபடம்"
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
        onPointerLeave={(event) => !box.current.hasPointerCapture(event.pointerId) && up(event)}
        onKeyDown={key}
        onDoubleClick={(event) => !event.target.closest('button') && move(0, 0, 1, ...spot(event))}
      >
        <div className="map-ground" aria-hidden="true">
          {squares.map((s) => (
            <img
              key={s.key}
              src={square(s.z, s.x, s.y)}
              alt=""
              draggable={false}
              referrerPolicy="strict-origin-when-cross-origin"
              style={{ ...put([s.left, s.top]), width: s.side + 0.5, height: s.side + 0.5 }}
              onLoad={() => setMissing(false)}
              onError={() => setMissing(true)}
            />
          ))}
        </div>
        {here && view && (
          <span className="map-here" style={put(at(here.at))} role="img" aria-label="நீங்கள் இருக்கும் இடம்">
            <i style={{ width: 2 * doubt, height: 2 * doubt }} />
          </span>
        )}
        {found && view && (
          <span className="map-found" style={put(at(found.at))}>
            <b>{found.name}</b>
          </span>
        )}
        {view &&
          marks.map((mark) => (
            <button
              key={mark.id}
              type="button"
              className="map-point"
              style={put(at(mark.at))}
              aria-label={mark.name}
              aria-pressed={mark.id === chosen}
              onClick={() => !moved.current && onChoose(mark.id)}
            >
              <svg viewBox="0 0 24 32" aria-hidden="true">
                <path d="M12 31C5 21 1.5 17 1.5 11.5a10.5 10.5 0 0 1 21 0C22.5 17 19 21 12 31z" />
                <circle cx="12" cy="11.5" r="4" />
              </svg>
            </button>
          ))}
      </div>
      <div className="map-zoom">
        <button type="button" aria-label="பெரிதாக்க" onClick={() => move(0, 0, 1)}>
          +
        </button>
        <button type="button" aria-label="சிறிதாக்க" onClick={() => move(0, 0, -1)}>
          −
        </button>
      </div>
      {children}
      {missing && <p className="map-missing">வரைபடத்தின் பின்னணி வரவில்லை. இணைப்பைப் பார்க்க</p>}
      <a className="map-source" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
        © OpenStreetMap
      </a>
    </div>
  )
}
