import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Art from './Art.jsx'
import Model from './Model.jsx'
import { hasLetters, letters, paintBadge, paintPoint } from './badges.js'
import { drawKovil, atKovil } from './campus.js'
import { drawPlans } from './plans.js'
import { drawGround, flat, loadGround } from './ground.js'

const NONE = []

/** How near the piece of the map is for its size: wide pictures come a little nearer, low ones stand further off */
export const nearness = (close, [w, h]) => close + Math.max(0, Math.log2(w / 262)) * 0.6 + Math.min(0, Math.log2(h / 116))

/** A still piece of the map round a place, with the inscriptions marked on it. close: how near; names: whether the shrines are named; bare: the temple's own mark stands in the middle */
export function Peek({ at, close, marks, names = false, bare = false, spot = null, sign = null }) {
  const canvas = useRef(null)
  const [size, setSize] = useState([0, 0])
  const [ground, setGround] = useState(null)
  useEffect(() => {
    let open = true
    loadGround().then(
      (got) => open && setGround(got),
      () => {},
    )
    const measure = () => setSize([canvas.current.clientWidth, canvas.current.clientHeight])
    const watch = new ResizeObserver(measure)
    watch.observe(canvas.current)
    measure()
    return () => {
      open = false
      watch.disconnect()
    }
  }, [])
  const [x, y] = flat(at)
  const [w, h] = size
  const z = nearness(close, size)
  useEffect(() => {
    if (!ground || !w) return
    const paint = () => {
      const dots = Math.min(2, window.devicePixelRatio || 1)
      const el = canvas.current
      el.width = Math.round(w * dots)
      el.height = Math.round(h * dots)
      const brush = el.getContext('2d')
      brush.scale(dots, dots)
      const lamp = 'lamp' in document.documentElement.dataset
      const view = { x, y, z }
      drawGround(brush, ground, view, w, h, lamp, names)
      if (atKovil(view, w, h)) drawKovil(brush, view, w, h, lamp, names)
      drawPlans(brush, ground, view, w, h, lamp, true, spot, sign)
    }
    paint()
    const lamps = new MutationObserver(paint)
    lamps.observe(document.documentElement, { attributes: true, attributeFilter: ['data-lamp'] })
    return () => lamps.disconnect()
  }, [ground, w, h, x, y, z, names, spot, sign?.kind, sign?.green])
  const world = 256 * 2 ** z
  return (
    <span className="map-peek" aria-hidden="true">
      <canvas ref={canvas} />
      {bare && !marks.length && (
        <span className="map-dot is-temple" style={{ left: '50%', top: '50%' }}>
          <Model name="temple" bare />
        </span>
      )}
      {w > 0 &&
        marks.map((mark) => {
          const [mx, my] = flat(mark.at)
          return (
            <span key={mark.id} className="map-dot" style={{ left: (mx - x) * world + w / 2, top: (my - y) * world + h / 2 }}>
              <Model name="stone" bare />
            </span>
          )
        })}
    </span>
  )
}

/** The first letter of a name: on its petal, or as point on the map with the number of inscriptions */
export function Badge({ tint, letter, point = false, many = 0, lit = false }) {
  const canvas = useRef(null)
  useLayoutEffect(() => {
    let open = true
    const paint = () => {
      if (!open) return
      const how = { tint, letter, many, lit, lamp: 'lamp' in document.documentElement.dataset }
      const draw = point ? paintPoint : paintBadge
      draw(canvas.current, how, Math.max(2, Math.min(3, window.devicePixelRatio || 1)))
    }
    paint()
    if (!hasLetters()) letters().then(paint)
    const lamps = new MutationObserver(paint)
    lamps.observe(document.documentElement, { attributes: true, attributeFilter: ['data-lamp'] })
    return () => {
      open = false
      lamps.disconnect()
    }
  }, [tint, letter, point, many, lit])
  return <canvas ref={canvas} className="map-badge" aria-hidden="true" />
}

/** A small top view for a row of the list, drawn once it comes into sight */
export function Thumb(peek) {
  const box = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        setSeen(true)
        watch.disconnect()
      },
      { rootMargin: '120px' },
    )
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [])
  return (
    <span className="map-thumb" ref={box} aria-hidden="true">
      {seen && <Peek {...peek} marks={NONE} bare={false} />}
    </span>
  )
}

const palm = (x, y, tall, lean) => (
  <g transform={`translate(${x} ${y})`}>
    <path className="is-trunk" d={`M0 0q${lean} ${-tall / 2} ${lean} ${-tall}`} />
    <path
      className="is-leaf"
      transform={`translate(${lean} ${-tall})`}
      d="M0 0q-13-7-20 5M0 0q12-8 20 4M0 0q-5-12-15-11M0 0q4-12 14-12M0 0q-9 3-11 14M0 0q8 3 10 13"
    />
  </g>
)

/** A drawn scene for a temple or a town: fields, palms and the river, with its picture in the middle */
export function Scene({ kind }) {
  return (
    <span className="map-scene" aria-hidden="true">
      <svg viewBox="0 0 276 112" preserveAspectRatio="xMidYMax slice">
        <path className="is-sky" d="M-200-300h700v500h-700z" />
        <circle className="is-sun" cx="188" cy="46" r="13" />
        <path className="is-far" d="M-200 78q90-22 170-8t130-6 120 4 280-8v80h-700z" />
        <path className="is-field" d="M-200 90q120-10 260-3t240-3 200 2v60h-700z" />
        <path className="is-river" d="M-200 108q110-9 230-3t250-3 220 1v40h-700z" />
        {palm(34, 100, 44, 5)}
        {palm(56, 98, 28, -3)}
        {palm(244, 100, 40, -5)}
      </svg>
      <Art name={kind} />
    </span>
  )
}
