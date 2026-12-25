import { useEffect, useRef, useState } from 'react'

// Pictures already drawn since the site was opened; they are not drawn again
const drawn = new Set()

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

async function load(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

function pixels(image) {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

// Group the inked pixels by the moment (0–255) at which they appear
function byMoment(picture, times) {
  const groups = Array.from({ length: 256 }, () => [])
  for (let i = 0; i < picture.data.length; i += 4) {
    if (picture.data[i + 3]) groups[times.data[i]].push(i)
  }
  return groups
}

// Chips of stone that fly from the chisel and fall
function makeDust(canvas, imageWidth) {
  const ctx = canvas.getContext('2d')
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  const { clientWidth, clientHeight } = canvas
  canvas.width = clientWidth * ratio
  canvas.height = clientHeight * ratio
  ctx.scale(ratio, ratio)
  const size = clientWidth / 460
  const zoom = clientWidth / imageWidth
  const colours = ['#8a5a2f', '#b98a55', '#70341a', '#d8b27c']
  let chips = []
  return {
    burst(x, y, count) {
      for (let i = 0; i < count; i++) {
        chips.push({
          x: x * zoom,
          y: y * zoom,
          vx: (Math.random() - 0.5) * 90 * size,
          vy: (-20 - Math.random() * 70) * size,
          r: (0.7 + Math.random() * 1.7) * Math.max(0.7, size),
          life: 0.7 + Math.random() * 0.7,
          age: 0,
          colour: colours[Math.floor(Math.random() * colours.length)],
        })
      }
    },
    // Returns false once the last chip has settled
    step(seconds) {
      ctx.clearRect(0, 0, clientWidth, clientHeight)
      chips = chips.filter((chip) => (chip.age += seconds) < chip.life)
      for (const chip of chips) {
        chip.vy += 330 * size * seconds
        chip.x += chip.vx * seconds
        chip.y += chip.vy * seconds
        ctx.globalAlpha = 0.85 * (1 - chip.age / chip.life)
        ctx.fillStyle = chip.colour
        ctx.fillRect(chip.x - chip.r, chip.y - chip.r, chip.r * 2, chip.r * 1.6)
      }
      ctx.globalAlpha = 1
      return chips.length > 0
    },
  }
}

/**
 * An image that draws itself line by line when the site opens.
 * `times` is a grey picture of the same size: darker parts are drawn first.
 */
export default function DrawnImage({ src, times, seconds, dust = false, className = '', alt = '' }) {
  const sheet = useRef(null)
  const dustSheet = useRef(null)
  const [done, setDone] = useState(() => drawn.has(src) || still())

  useEffect(() => {
    if (done) return
    let frame
    let live = true
    const finish = () => {
      drawn.add(src)
      if (live) setDone(true)
    }

    Promise.all([load(src), load(times)])
      .then(([image, timeImage]) => {
        if (!live) return
        const picture = pixels(image)
        const groups = byMoment(picture, pixels(timeImage))
        const canvas = sheet.current
        canvas.width = picture.width
        canvas.height = picture.height
        const ctx = canvas.getContext('2d')
        const shown = ctx.createImageData(picture.width, picture.height)
        const from = new Uint32Array(picture.data.buffer)
        const to = new Uint32Array(shown.data.buffer)
        const chips = dust ? makeDust(dustSheet.current, picture.width) : null
        let begin
        let before
        let next = 0

        const tick = (now) => {
          begin ??= now
          const passed = Math.min(0.05, (now - (before ?? now)) / 1000)
          before = now
          const upTo = Math.min(256, Math.floor(((now - begin) / 1000 / seconds) * 256))
          let tip
          for (; next < upTo; next++) {
            const group = groups[next]
            for (const i of group) to[i / 4] = from[i / 4]
            if (group.length) tip = group
          }
          if (tip) {
            ctx.putImageData(shown, 0, 0)
            if (chips) {
              const at = tip[Math.floor(Math.random() * tip.length)] / 4
              chips.burst(at % picture.width, Math.floor(at / picture.width), 4)
            }
          }
          const falling = chips?.step(passed)
          if (next < 256 || falling) frame = requestAnimationFrame(tick)
          else finish()
        }
        frame = requestAnimationFrame(tick)
      })
      .catch(finish)

    return () => {
      live = false
      cancelAnimationFrame(frame)
    }
  }, [src, times, seconds, dust, done])

  return (
    <span className={`drawn ${className}`}>
      <img src={src} alt={alt} style={done ? undefined : { opacity: 0 }} />
      {!done && <canvas ref={sheet} aria-hidden="true" />}
      {!done && dust && <canvas ref={dustSheet} className="dust" aria-hidden="true" />}
    </span>
  )
}
