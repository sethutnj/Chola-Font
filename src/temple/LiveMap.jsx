import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { letters } from './badges.js'
import { Badge } from './Picture.jsx'
import { INSIDE, KOVIL, atKovil, drawKovil } from './campus.js'
import { drawPlans, insideOf, isBare, namePlans } from './plans.js'
import { drawGround, flat, loadGround, temples, unflat, within } from './ground.js'
import { PIN, drawTemples } from './pins.js'
import { joined } from './lens.js'

// A small map of our own: a plain ground with few details, drawn by the site itself (ground.js). Only up close,
// where streets and buildings help, or far from Tamil Nadu, are the squares of OpenStreetMap asked for, with the
// site's address alone, as their rules want. Everything moves at once, once for each picture the screen shows,
// without going through React.
const SQUARE = 256
const FAR = 5
const NEAR = 21
const LAST = 19 // the closest squares there are; closer than that they are enlarged
const STREETS = 15.5 // from here on the squares are shown
const KEEP = 160

const clamp = (v, low, high) => Math.min(high, Math.max(low, v))
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The view that shows all these places */
function around(places, [w, h], close = 18, pad = { left: 0, right: 0, top: 0, bottom: 0 }) {
  const all = places.map(flat)
  const [left, right] = [Math.min(...all.map(([x]) => x)), Math.max(...all.map(([x]) => x))]
  const [top, foot] = [Math.min(...all.map(([, y]) => y)), Math.max(...all.map(([, y]) => y))]
  const [wide, high] = [Math.max(120, w - pad.left - pad.right), Math.max(120, h - pad.top - pad.bottom)]
  const room = Math.min((wide * 0.62) / Math.max(right - left, 1e-9), (high * 0.62) / Math.max(foot - top, 1e-9))
  const z = clamp(Math.log2(room / SQUARE), FAR, close)
  // In the middle of what the panel leaves free
  const world = SQUARE * 2 ** z
  return { x: (left + right) / 2 - (pad.left - pad.right) / 2 / world, y: (top + foot) / 2 - (pad.top - pad.bottom) / 2 / world, z }
}

// The map itself, outside React: it knows the view, paints it, and keeps the marks on their places
function makeMap(box, canvas, tell, pads, join) {
  const brush = canvas.getContext('2d')
  const squares = new Map()
  let [w, h, view, ground, asked, going, wanted] = [0, 0, null, null, 0, null, 0]
  let marks = []
  let groups = [] // the inscriptions that would cover each other, and for which nearness and marks that was found
  let sorted = null
  let over = false
  let holy = false // whether the temples are shown, and the name of the chosen one
  let picked = null
  let counts = {} // how many inscriptions each has

  const isSeen = ({ seen, from }) => !seen || (seen === 'near') === view.z >= from
  // Found anew only when the nearness or the marks change, not while the map is dragged
  const sort = (world) => {
    if (sorted?.[0] === view.z && sorted[1] === marks) return
    sorted = [view.z, marks]
    const was = groups.map(({ key }) => key).join()
    groups = joined(marks.filter((m) => m.id && isSeen(m)), world)
    if (groups.map(({ key }) => key).join() !== was) join(groups.map(({ key, ids, x, y }) => ({ key, ids, at: unflat([x, y]) })))
  }

  const paint = () => {
    asked = 0
    if (over || !view || !w) return
    if (going) going()
    const dots = Math.min(2, window.devicePixelRatio || 1)
    if (canvas.width !== Math.round(w * dots) || canvas.height !== Math.round(h * dots)) {
      canvas.width = Math.round(w * dots)
      canvas.height = Math.round(h * dots)
    }
    brush.setTransform(dots, 0, 0, dots, 0, 0)
    const lamp = 'lamp' in document.documentElement.dataset
    // The Periya Kovil is drawn by the site itself, on its own ground
    const kovil = ground && atKovil(view, w, h)
    const inside = view.z >= INSIDE
    const streets = !kovil && (view.z >= STREETS || view.z < 6 || !within(unflat([view.x, view.y])))
    if (ground) drawGround(brush, ground, view, w, h, lamp, !streets, marks.find((m) => m.el.className === 'map-found'))
    else brush.clearRect(0, 0, w, h)
    if (streets) street(lamp)
    if (kovil) drawKovil(brush, view, w, h, lamp)
    if (ground) drawPlans(brush, ground, view, w, h, lamp)
    if (holy && ground) drawTemples(brush, ground, view, w, h, lamp, picked, counts, ({ name, plan }) => (name === KOVIL ? inside : plan && !isBare(plan) && view.z >= insideOf(plan)))
    if (ground) namePlans(brush, ground, view, w, h, lamp)
    const world = SQUARE * 2 ** view.z
    sort(world)
    // Those of a group are hidden only once its own round is there
    const rounds = groups.filter(({ key }) => marks.some((m) => m.group === key))
    for (const mark of marks) {
      const { el, x, y, off, at, id, group } = mark
      if (group ? !rounds.some(({ key }) => key === group) : !isSeen(mark) || (id && rounds.some(({ ids }) => ids.includes(id)))) {
        el.style.visibility = 'hidden'
        continue
      }
      const dx = ((((x - view.x + 0.5) % 1) + 1) % 1) - 0.5
      el.style.transform = `translate3d(${Math.round(w / 2 + dx * world)}px, ${Math.round(h / 2 + (y - view.y) * world)}px, 0)`
      el.style.visibility = 'visible'
      if (off === undefined) continue
      const wide = (2 * off * world) / (40075017 * Math.cos((at[0] * Math.PI) / 180))
      el.firstChild.style.width = el.firstChild.style.height = `${wide}px`
    }
  }
  const soon = () => {
    asked ||= requestAnimationFrame(paint)
  }

  const fetchSquare = (key) => {
    const img = new Image()
    img.referrerPolicy = 'strict-origin-when-cross-origin'
    img.decoding = 'async'
    squares.set(key, img)
    img.onload = () => {
      tell(false)
      soon()
    }
    img.onerror = () => {
      squares.delete(key)
      if (!over) tell(true)
    }
    img.src = `https://tile.openstreetmap.org/${key}.png`
    if (squares.size > KEEP) squares.delete(squares.keys().next().value)
  }
  const ready = (key) => {
    const img = squares.get(key)
    return img?.complete && img.naturalWidth ? img : null
  }
  function street(lamp) {
    const world = SQUARE * 2 ** view.z
    const z = clamp(Math.round(view.z), 0, LAST)
    const many = 2 ** z
    const side = world / many
    const [left, top] = [view.x * world - w / 2, view.y * world - h / 2]
    // While the nearness changes only what is there already is shown; new squares are asked for once it rests
    const resting = !going && performance.now() - wanted > 120
    if (!resting && !going) setTimeout(soon, 130)
    for (let y = Math.max(0, Math.floor(top / side)); y <= Math.min(many - 1, Math.floor((top + h) / side)); y++) {
      for (let i = Math.floor(left / side); i <= Math.floor((left + w) / side); i++) {
        const x = ((i % many) + many) % many
        const key = `${z}/${x}/${y}`
        if (resting && !squares.has(key)) fetchSquare(key)
        const place = [i * side - left, y * side - top, side + 0.5, side + 0.5]
        const img = ready(key)
        if (img) {
          brush.drawImage(img, ...place)
          continue
        }
        // Till it comes: the part of a farther square that covers it, else the nearer ones inside it
        for (let up = 1; up < 5 && z - up >= 0; up++) {
          const by = 2 ** up
          const wider = ready(`${z - up}/${Math.floor(x / by)}/${Math.floor(y / by)}`)
          if (!wider) continue
          const part = SQUARE / by
          brush.drawImage(wider, (x % by) * part, (y % by) * part, part, part, ...place)
          break
        }
        for (let n = 0; n < 4; n++) {
          const inner = ready(`${z + 1}/${2 * x + (n % 2)}/${2 * y + (n >> 1)}`)
          if (inner) brush.drawImage(inner, place[0] + ((n % 2) * side) / 2, place[1] + ((n >> 1) * side) / 2, side / 2 + 0.5, side / 2 + 0.5)
        }
      }
    }
    // Toned to the paper, so the marks stand out
    brush.globalCompositeOperation = 'multiply'
    brush.fillStyle = lamp ? '#8b94a1' : '#fbfaf6'
    brush.fillRect(0, 0, w, h)
    brush.globalCompositeOperation = 'source-over'
    brush.fillStyle = lamp ? 'rgb(32 36 43 / 34%)' : 'rgb(240 237 228 / 22%)'
    brush.fillRect(0, 0, w, h)
  }

  // Goes on by itself for a while: `step` gets how far along it is, 0 to 1
  const glide = (time, step) => {
    const start = performance.now()
    going = () => {
      const t = Math.min(1, (performance.now() - start) / time)
      step(t)
      if (t < 1) return soon()
      going = null
      wanted = 0
      soon()
    }
    soon()
  }
  const stop = () => (going = null)

  const move = (dx, dy, by = 0, px = 0, py = 0) => {
    if (!view) return
    const z = clamp(view.z + by, FAR, NEAR)
    const [before, after] = [SQUARE * 2 ** view.z, SQUARE * 2 ** z]
    if (by) wanted = performance.now()
    view = {
      z,
      x: (((view.x + px / before - (px + dx) / after) % 1) + 1) % 1,
      y: clamp(view.y + py / before - (py + dy) / after, 0.02, 0.98),
    }
    soon()
  }

  letters().then(soon)
  loadGround().then(
    (got) => {
      ground = got
      soon()
      document.fonts?.load("15px 'Kavivanar'", 'அக').then(() => {
        got.names.clear()
        soon()
      })
    },
    () => tell(true),
  )
  const lamps = new MutationObserver(soon)
  lamps.observe(document.documentElement, { attributes: true, attributeFilter: ['data-lamp'] })

  return {
    move,
    stop,
    temples(on, name, many) {
      ;[holy, picked, counts] = [on, name, many]
      soon()
    },
    /** The place at this spot */
    place(px, py) {
      const world = SQUARE * 2 ** view.z
      return unflat([view.x + px / world, view.y + py / world])
    },
    /** The temple drawn at this spot */
    pick(px, py) {
      if (!holy || !ground || !view) return null
      const world = SQUARE * 2 ** view.z
      const far = ({ flat: [x, y] }) => Math.hypot((x - view.x) * world - px, (y - view.y) * world - PIN - py)
      return temples(ground, view.z).filter((t) => far(t) < 24).sort((a, b) => far(a) - far(b))[0] ?? null
    },
    zoom(by, px = 0, py = 0) {
      if (still()) return move(0, 0, by, px, py)
      let done = 0
      glide(220, (t) => {
        const now = by * (1 - (1 - t) ** 3)
        move(0, 0, now - done, px, py)
        done = now
      })
    },
    // Let go in the middle of a drag, the map runs on a little
    throwOn(vx, vy) {
      if (still() || Math.hypot(vx, vy) < 0.15) return
      let done = 0
      glide(700, (t) => {
        const now = 230 * (1 - (1 - t) ** 3)
        move(vx * (now - done), vy * (now - done))
        done = now
      })
    },
    resize(wide, high) {
      ;[w, h] = [wide, high]
      paint()
    },
    show(places, close) {
      const to = around(places, [w, h], close === 'same' ? view?.z : close, pads())
      const world = SQUARE * 2 ** Math.min(to.z, view?.z ?? 0)
      const near = view && Math.hypot(to.x - view.x, to.y - view.y) * world < 1500
      if (!near || still()) {
        stop()
        view = to
        return soon()
      }
      const from = view
      glide(450, (t) => {
        const e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2
        view = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, z: from.z + (to.z - from.z) * e }
      })
    },
    // Each mark's element and place
    mark() {
      marks = [...box.querySelectorAll('[data-at]')].map((el) => {
        const at = el.dataset.at.split(',').map(Number)
        const [x, y] = flat(at)
        return { el, at, x, y, id: el.dataset.stone, group: el.dataset.group, seen: el.dataset.seen, from: Number(el.dataset.from), off: el.dataset.off === undefined ? undefined : Number(el.dataset.off) }
      })
      paint()
    },
    end() {
      over = true
      cancelAnimationFrame(asked)
      lamps.disconnect()
    },
  }
}

/**
 * marks: [{ id, name, at, icon, many, seen }], with `icon` for a picture in place of the stone, `many` for a temple of so many inscriptions and `seen` 'near' or 'far' for
 * one that shows only inside the Periya Kovil or only from farther off; here: { at, off } of the phone, if known; found: { name, at } searched for.
 * show: { places, close, key }: the places to bring into view whenever its key changes; close 'same' keeps the nearness.
 * card: { at, content, above } stands over a place, or above the mark that stands there. holy: shows the temples. pads() tells how much of each side is covered.
 * onGroup: inscriptions that would cover each other join into one round, and their ids are told when it is pressed.
 * onSpot, in place of onTemple, is told the place that was tapped.
 * children(zoom) gives what stands on the map
 */
export default function LiveMap({ marks, pictures, counts, here, found, chosen, show, card, holy, pads, onChoose, onTemple, onGroup, onSpot, children }) {
  const box = useRef(null)
  const canvas = useRef(null)
  const map = useRef(null)
  const padded = useRef(pads)
  padded.current = pads
  const [missing, setMissing] = useState(false)
  const [groups, setGroups] = useState([])
  const keys = groups.map(({ key }) => key).join()
  useLayoutEffect(() => {
    const made = makeMap(box.current, canvas.current, setMissing, () => padded.current(), onGroup ? setGroups : () => {})
    map.current = made
    const measure = () => made.resize(box.current.clientWidth, box.current.clientHeight)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(box.current)
    return () => {
      watch.disconnect()
      clearTimeout(single.current)
      made.end()
    }
  }, [])
  useLayoutEffect(() => map.current.show(show.places, show.close), [show.key])
  useLayoutEffect(() => map.current.mark(), [marks.map((m) => `${m.id}${m.at}${m.many}${m.seen}`).join(), here, found, card, keys])
  useLayoutEffect(() => map.current.temples(holy, chosen, counts), [holy, chosen, counts])

  const fingers = useRef(new Map())
  const moved = useRef(false)
  const trail = useRef([])
  const tapped = useRef(null)
  const single = useRef(0)
  const spot = (event) => {
    const all = box.current.getBoundingClientRect()
    return [event.clientX - all.left - all.width / 2, event.clientY - all.top - all.height / 2]
  }
  const down = (event) => {
    if (event.button) return
    map.current.stop()
    if (!fingers.current.size) moved.current = false
    trail.current = []
    fingers.current.set(event.pointerId, spot(event))
  }
  const drag = (event) => {
    const was = fingers.current.get(event.pointerId)
    if (!was) return
    const now = spot(event)
    // A finger is never quite still: a mark may still be tapped
    if (!moved.current && fingers.current.size === 1) {
      if (Math.hypot(now[0] - was[0], now[1] - was[1]) < 5) return
    }
    if (!moved.current) {
      moved.current = true
      fingers.current.forEach((_, id) => box.current.setPointerCapture(id))
      fingers.current.set(event.pointerId, now)
      return
    }
    const other = [...fingers.current].find(([id]) => id !== event.pointerId)?.[1]
    fingers.current.set(event.pointerId, now)
    if (!other) {
      trail.current = [...trail.current.filter(([time]) => event.timeStamp - time < 90), [event.timeStamp, ...now]]
      return map.current.move(now[0] - was[0], now[1] - was[1])
    }
    trail.current = []
    const apart = (p) => Math.max(20, Math.hypot(p[0] - other[0], p[1] - other[1]))
    const [ox, oy] = [(was[0] + other[0]) / 2, (was[1] + other[1]) / 2]
    map.current.move((now[0] - was[0]) / 2, (now[1] - was[1]) / 2, Math.log2(apart(now) / apart(was)), ox, oy)
  }
  const up = (event) => {
    if (!fingers.current.delete(event.pointerId) || fingers.current.size) return
    const [first, last] = [trail.current[0], trail.current.at(-1)]
    trail.current = []
    if (event.type !== 'pointerup' || !first || last[0] - first[0] < 10 || event.timeStamp - last[0] > 60) return
    const time = last[0] - first[0]
    map.current.throwOn((last[1] - first[1]) / time, (last[2] - first[2]) / time)
  }
  // The page must not zoom or scroll with the map, which only a listener of this kind can stop
  useEffect(() => {
    const el = box.current
    const wheel = (event) => {
      event.preventDefault()
      const [x, y] = spot(event)
      map.current.stop()
      // Two fingers spread on a trackpad come as small turns of a wheel with ctrl held
      const rate = event.deltaMode ? 0.05 : event.ctrlKey ? 0.015 : 0.004
      map.current.move(0, 0, clamp(-event.deltaY * rate, -1, 1), x, y)
    }
    // Safari tells of the trackpad in its own way; on its phones the fingers are already followed
    let size = 1
    const spread = (event) => {
      event.preventDefault()
      if (event.type === 'gesturestart') size = 1
      else if (!fingers.current.size) map.current.move(0, 0, Math.log2(event.scale / size), ...spot(event))
      size = event.scale
    }
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('gesturestart', spread, { passive: false })
    el.addEventListener('gesturechange', spread, { passive: false })
    return () => {
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('gesturestart', spread)
      el.removeEventListener('gesturechange', spread)
    }
  }, [])
  const key = (event) => {
    if (event.target !== box.current) return
    const step = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[event.key]
    const by = { '+': 1, '=': 1, '-': -1 }[event.key]
    if (!step && !by) return
    event.preventDefault()
    if (step) map.current.move(...step)
    else map.current.zoom(by)
  }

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
        // A finger is held first by what it touches; that hold ends as the map takes it over, which is no letting go
        onLostPointerCapture={(event) => event.target === box.current && up(event)}
        onPointerLeave={(event) => !box.current.hasPointerCapture(event.pointerId) && up(event)}
        onKeyDown={key}
        onClick={(event) => {
          if (moved.current || event.target.closest('button, .map-card')) return
          // Two quick taps go closer. Counted here, since not every phone tells of a double click
          const [now, last] = [spot(event), tapped.current]
          tapped.current = [event.timeStamp, ...now]
          if (last && event.timeStamp - last[0] < 350 && Math.hypot(now[0] - last[1], now[1] - last[2]) < 30) {
            tapped.current = null
            clearTimeout(single.current)
            return map.current.zoom(1, ...now)
          }
          if (!onSpot) return onTemple(map.current.pick(...now))
          // A second tap may follow, which means closer and marks nothing
          const place = map.current.place(...now)
          clearTimeout(single.current)
          single.current = setTimeout(() => onSpot(place), 360)
        }}
      >
        <canvas className="map-ground" ref={canvas} aria-hidden="true" />
        {here && (
          <span className="map-here" data-at={here.at.join()} data-off={here.off} role="img" aria-label="நீங்கள் இருக்கும் இடம்">
            <i />
          </span>
        )}
        {found && (
          <span className="map-found" data-at={found.at.join()}>
            <b>{found.name}</b>
          </span>
        )}
        {marks.map((mark) => (
          <button
            key={mark.id}
            type="button"
            className={mark.icon ? `map-point is-${mark.icon}` : 'map-point'}
            data-at={mark.at.join()}
            data-stone={onGroup && !mark.icon && !mark.many ? mark.id : undefined}
            data-seen={mark.seen}
            data-from={mark.from ?? INSIDE}
            aria-label={mark.many ? `${mark.name}, ${mark.many} கல்வெட்டு` : mark.name}
            aria-pressed={mark.id === chosen}
            onClick={() => !moved.current && onChoose(mark.id)}
          >
            <Badge {...pictures(mark)} point many={mark.many} lit={mark.id === chosen} />
            {mark.coin && <img className="map-coin" src={mark.coin} alt="" draggable="false" />}
          </button>
        ))}
        {groups.map(({ key, ids, at }) => (
          <button
            key={key}
            type="button"
            className={key === chosen ? 'map-point is-open' : 'map-point'}
            data-at={at.join()}
            data-group={key}
            aria-label={`${ids.length} கல்வெட்டுகள்`}
            aria-pressed={key === chosen || ids.includes(chosen)}
            onClick={() => !moved.current && onGroup({ key, ids, at })}
          >
            <Badge tint={0} letter="" point many={ids.length} lit={key === chosen || ids.includes(chosen)} />
          </button>
        ))}
        {card && (
          <div className={`map-card${card.above ? ' is-above' : ''}${card.lens ? ' is-lens' : ''}`} data-at={card.at.join()} key={card.at.join()}>
            {card.content}
          </div>
        )}
      </div>
      {children((by) => map.current.zoom(by))}
      {missing && <p className="map-missing">வரைபடத்தின் பின்னணி வரவில்லை. இணைப்பைப் பார்க்க</p>}
    </div>
  )
}
