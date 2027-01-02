import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

// The list at the foot of upright screens: a finger anywhere on it draws it up or down, and it comes to rest at one of
// three heights. The same heights stand in index.css (.map-panel).
// While it moves it has its full height and is only slid: to lay out the long list anew for every picture was too much for a phone

const LOW = 122 // its handle and the great buttons
/** So far a finger goes before it is known which way it means */
export const SLACK = 4
/** Its three heights on a page this high: folded, as at first, and open */
export const stops = (high, foot = 0) => [LOW + foot, Math.max(262, high * 0.42), Math.min(high * 0.8, high - 124)]

/** { level: 0 folded, 1 as at first, 2 open; setLevel; hold: for the props of its handle }. panel: a ref to the sheet */
export function useSheet(panel) {
  const [level, setRest] = useState(1)
  // The one it is gliding to after a finger let go of it
  const goal = useRef(null)
  const setLevel = useCallback((next) => {
    const bound = goal.current
    goal.current = null
    setRest((n) => (typeof next === 'function' ? next(bound ?? n) : next))
  }, [])
  const drag = useRef(null)
  const moved = useRef(false)
  // How it is slid just now: { full: its height meanwhile, rest: the height the page has laid out, timer }
  const slid = useRef(null)
  // Where it last came to rest, and on a page how high
  const rested = useRef(null)

  const upright = () => getComputedStyle(panel.current.querySelector('.map-handle')).display !== 'none'
  const page = () => panel.current.closest('.map-page').clientHeight
  /** How much of it is in sight */
  const shown = () => panel.current.parentElement.getBoundingClientRect().bottom - panel.current.getBoundingClientRect().top

  /** Brings it to a height without laying anything out again. ms: how long it takes */
  const slide = (height, ms = 0) => {
    const el = panel.current
    const { full, rest } = slid.current
    const how = ms ? `transform ${ms}ms cubic-bezier(0.2, 0.8, 0.25, 1)` : 'none'
    el.style.transition = how
    el.style.transform = `translate3d(0, ${full - height}px, 0)`
    // The zoom buttons ride on it
    const tools = el.parentElement.querySelector('.map-tools')
    tools.style.transition = ms ? `${how}, opacity ${ms}ms` : 'none'
    tools.style.transform = `translate3d(0, ${rest - height}px, 0)`
    const [, middle, open] = stops(page())
    tools.style.opacity = Math.min(1, Math.max(0, (open - height) / (open - middle)))
  }
  const lift = (rest, full) => {
    const el = panel.current
    clearTimeout(slid.current?.timer)
    slid.current = { rest, full }
    el.style.height = `${full}px`
    el.style.marginTop = `${rest - full}px`
  }
  /** Back to the height the page gives it */
  const settle = () => {
    clearTimeout(slid.current?.timer)
    slid.current = null
    for (const el of [panel.current, panel.current?.parentElement.querySelector('.map-tools')])
      if (el) el.style.height = el.style.marginTop = el.style.transform = el.style.transition = el.style.opacity = ''
  }
  const glide = (height, ms) => {
    slide(height, ms)
    slid.current.timer = setTimeout(settle, ms + 30)
  }
  useEffect(() => () => clearTimeout(slid.current?.timer), [])

  // Whatever else gives it another height, it glides there too
  useLayoutEffect(() => {
    if (drag.current?.on || goal.current !== null || !panel.current) return
    const high = page()
    const from = slid.current ? shown() : rested.current?.height
    const same = rested.current?.high === high
    settle()
    const height = panel.current.offsetHeight
    rested.current = { height, high }
    if (!same || !upright() || Math.abs(from - height) < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    lift(height, Math.max(from, height))
    slide(from)
    // The first place must have been drawn before it can glide away from it
    panel.current.getBoundingClientRect()
    glide(height, 300)
  })

  const begin = useCallback((x, y, target) => {
    const el = panel.current
    const list = target.closest('.map-list')
    const high = page()
    const all = stops(high, parseFloat(getComputedStyle(el).paddingBottom) || 0)
    // On short screens the middle one is folded too while a card is open
    if (high < 640 && el.closest('.has-card')) all[1] = all[0]
    // A handle of the years goes sideways by itself
    drag.current = upright() && !target.closest('.map-hill input') ? { x, y, list, all, last: [] } : null
    moved.current = false
  }, [])

  /** Whether the sheet follows this finger; else the list or the row of towns scrolls by itself */
  const move = useCallback((x, y, time) => {
    const d = drag.current
    if (!d) return false
    const by = y - d.y
    if (!d.on) {
      if (Math.hypot(x - d.x, by) < SLACK) return false
      const now = shown()
      const scrolls = d.list && (by > 0 ? d.list.scrollTop > 0 : now >= d.all[2] - 2)
      if (Math.abs(x - d.x) > Math.abs(by) || scrolls) {
        drag.current = null
        return false
      }
      // It sets off from where it is, without a jump
      const rest = slid.current?.rest ?? panel.current.offsetHeight
      Object.assign(d, { on: true, from: now, start: y })
      lift(rest, d.all[2])
      moved.current = true
    }
    const want = d.from - (y - d.start)
    d.now = Math.min(d.all[2], Math.max(d.all[0], want))
    slide(d.now)
    // Once it is open, the same finger goes on through the list
    if (d.list && (want > d.all[2] || d.list.scrollTop > 0)) d.list.scrollTop = Math.max(0, want - d.all[2])
    d.last = [...d.last.filter(([t]) => time - t < 90), [time, y]]
    d.way = by
    return true
  }, [])

  const end = useCallback((time) => {
    const d = drag.current
    drag.current = null
    if (!d?.on) return
    const { now } = d
    if (now === undefined) return settle()
    const [first, last] = [d.last[0], d.last.at(-1)]
    const speed = last && time - last[0] < 90 && last[0] > first[0] ? (first[1] - last[1]) / (last[0] - first[0]) : 0
    // A short pull is enough for the next height that way, and a flick goes on past the one it is at; a mere touch changes nothing
    const flick = Math.abs(speed) > 0.35
    const up = flick ? speed > 0 : d.way < 0
    const nearest = (all) => all.reduce((best, h) => (Math.abs(h - now) < Math.abs(best - now) ? h : best))
    const past = flick ? now : d.from
    const ahead = d.all.filter((h) => (up ? h > past + 2 : h < past - 2))
    const still = !flick && Math.abs(d.way) < 32
    const height = still ? nearest(d.all) : ahead.length ? nearest(ahead) : d.all[up ? 2 : 0]
    // A fast finger is followed fast
    const ms = Math.round(Math.min(340, Math.max(180, Math.abs(height - now) / Math.max(Math.abs(speed), 0.5))))
    const to = height === d.all[1] ? 1 : d.all.indexOf(height)
    glide(height, ms)
    // The new height is laid out only when it has come to rest, and in one go
    goal.current = to
    clearTimeout(slid.current.timer)
    slid.current.timer = setTimeout(() => {
      goal.current = null
      flushSync(() => setRest(to))
      settle()
    }, ms + 20)
  }, [])

  // React's own touch handlers could not keep the page from scrolling
  useEffect(() => {
    const el = panel.current
    const start = (event) => (event.touches.length === 1 ? begin(event.touches[0].clientX, event.touches[0].clientY, event.target) : end(event.timeStamp))
    const go = (event) => {
      if (move(event.touches[0].clientX, event.touches[0].clientY, event.timeStamp) && event.cancelable) event.preventDefault()
    }
    const stop = (event) => end(event.timeStamp)
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', go, { passive: false })
    el.addEventListener('touchend', stop)
    el.addEventListener('touchcancel', stop)
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', go)
      el.removeEventListener('touchend', stop)
      el.removeEventListener('touchcancel', stop)
    }
  }, [])

  const mouse = (act) => (event) => event.pointerType === 'mouse' && act(event)
  const hold = {
    onPointerDown: mouse((event) => {
      event.currentTarget.setPointerCapture(event.pointerId)
      begin(event.clientX, event.clientY, event.currentTarget)
    }),
    onPointerMove: mouse((event) => event.buttons && move(event.clientX, event.clientY, event.timeStamp)),
    onPointerUp: mouse((event) => end(event.timeStamp)),
    onPointerCancel: mouse((event) => end(event.timeStamp)),
    onClick: () => {
      if (!moved.current) setLevel((n) => (n === 2 ? 1 : 2))
      moved.current = false
    },
  }
  return { level, setLevel, hold }
}
