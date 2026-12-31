import { useEffect, useRef, useState } from 'react'
import Art from './Art.jsx'
import { drawKovil, atKovil } from './campus.js'
import { drawGround, flat, loadGround } from './ground.js'

/** A still piece of the map round a place, with the inscriptions marked on it. close: how near; names: whether the shrines are named */
export function Peek({ at, close, marks, names = false }) {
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
  // Wide pictures come a little nearer, low ones stand further off
  const z = close + Math.max(0, Math.log2(w / 262)) * 0.6 + Math.min(0, Math.log2(h / 116))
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
    }
    paint()
    const lamps = new MutationObserver(paint)
    lamps.observe(document.documentElement, { attributes: true, attributeFilter: ['data-lamp'] })
    return () => lamps.disconnect()
  }, [ground, w, h, x, y, z, names])
  const world = 256 * 2 ** z
  return (
    <span className="map-peek" aria-hidden="true">
      <canvas ref={canvas} />
      {w > 0 &&
        marks.map((mark) => {
          const [mx, my] = flat(mark.at)
          return (
            <span key={mark.id} className="map-dot" style={{ left: (mx - x) * world + w / 2, top: (my - y) * world + h / 2 }}>
              இ
            </span>
          )
        })}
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
