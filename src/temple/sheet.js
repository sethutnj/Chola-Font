import { useCallback, useEffect, useRef, useState } from 'react'

// The list at the foot of upright screens: a finger anywhere on it draws it up or down, and it comes to rest at one of
// three heights. The same heights stand in index.css (.map-panel)

const LOW = 122 // its handle and the great buttons
/** Its three heights on a page this high: folded, as at first, and open */
export const stops = (high, foot = 0) => [LOW + foot, Math.max(262, high * 0.42), Math.min(high * 0.8, high - 124)]

/** { level: 0 folded, 1 as at first, 2 open; setLevel; hold: for the props of its handle }. panel: a ref to the sheet */
export function useSheet(panel) {
  const [level, setLevel] = useState(1)
  const drag = useRef(null)
  const moved = useRef(false)

  const begin = useCallback((x, y, target) => {
    const el = panel.current
    const upright = getComputedStyle(el.querySelector('.map-handle')).display !== 'none'
    const list = target.closest('.map-list')
    const high = el.closest('.map-page').clientHeight
    const all = stops(high, parseFloat(getComputedStyle(el).paddingBottom) || 0)
    // On short screens the middle one is folded too while a card is open
    if (high < 640 && el.closest('.has-card')) all[1] = all[0]
    drag.current = upright ? { x, y, list, from: el.offsetHeight, all, last: [] } : null
    moved.current = false
  }, [])

  /** Whether the sheet follows this finger; else the list or the row of towns scrolls by itself */
  const move = useCallback((x, y, time) => {
    const d = drag.current
    if (!d) return false
    const by = y - d.y
    if (!d.on) {
      if (!by && x === d.x) return false
      const open = d.from >= d.all[2] - 2
      const scrolls = d.list && (by > 0 ? d.list.scrollTop > 0 : open)
      if (Math.abs(x - d.x) > Math.abs(by) || scrolls) {
        drag.current = null
        return false
      }
      d.on = true
    }
    if (Math.abs(by) > 6) moved.current = true
    const want = d.from - by
    const el = panel.current
    el.style.transition = 'none'
    el.style.height = `${Math.min(d.all[2], Math.max(d.all[0], want))}px`
    // Once it is open, the same finger goes on through the list
    if (d.list) d.list.scrollTop = Math.max(0, want - d.all[2])
    d.last = [...d.last.filter(([t]) => time - t < 90), [time, y]]
    return true
  }, [])

  const end = useCallback((time) => {
    const d = drag.current
    drag.current = null
    if (!d?.on) return
    const el = panel.current
    const now = el.offsetHeight
    el.style.transition = el.style.height = ''
    const [first, last] = [d.last[0], d.last.at(-1)]
    const speed = last && time - last[0] < 90 && last[0] > first[0] ? (first[1] - last[1]) / (last[0] - first[0]) : 0
    // A short pull is enough for the next height that way, and a flick goes on past the one it is at; a mere touch changes nothing
    const up = Math.abs(speed) > 0.35 ? speed > 0 : now > d.from
    const nearest = (all) => all.reduce((best, h) => (Math.abs(h - now) < Math.abs(best - now) ? h : best))
    const past = Math.abs(speed) > 0.35 ? now : d.from
    const ahead = d.all.filter((h) => (up ? h > past + 2 : h < past - 2))
    const still = Math.abs(speed) <= 0.35 && Math.abs(now - d.from) < 32
    const to = d.all.indexOf(still ? nearest(d.all) : ahead.length ? nearest(ahead) : d.all[up ? 2 : 0])
    setLevel(d.all[to] === d.all[1] ? 1 : to)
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
