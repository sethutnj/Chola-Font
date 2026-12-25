// Draws only the letters, on a transparent background

const FONT = "'Chola Kalvettu', 'Kavivanar', cursive"
const INK = '#000000'
const ROOM = 2400
const MARGIN = 40
const MAX_HEIGHT = 4000

const pen = document.createElement('canvas').getContext('2d')

function letters(word) {
  if (window.Intl?.Segmenter) {
    return [...new Intl.Segmenter('ta', { granularity: 'grapheme' }).segment(word)].map((s) => s.segment)
  }
  return word.match(/[\s\S][\u0b82\u0bbe-\u0bcd\u0bd7]*/gu) ?? []
}

// Break the text into lines that fit, as the typing area does
function breakLines(text) {
  const fits = (line) => pen.measureText(line).width <= ROOM
  const lines = []
  for (const paragraph of text.trim().split('\n')) {
    let line = ''
    for (const word of paragraph.trim().split(/\s+/)) {
      const joined = line ? `${line} ${word}` : word
      if (fits(joined)) {
        line = joined
        continue
      }
      if (line) lines.push(line)
      line = ''
      for (const letter of letters(word)) {
        if (line && !fits(line + letter)) {
          lines.push(line)
          line = ''
        }
        line += letter
      }
    }
    lines.push(line)
  }
  return lines
}

/**
 * Draw `text` and return the canvas, cut close around the letters.
 * `scale` is the letter size as a share of the text width, as seen on screen.
 */
export function drawLetters(text, scale) {
  let size = scale * ROOM
  let lines
  for (;;) {
    pen.font = `${size}px ${FONT}`
    lines = breakLines(text)
    if (lines.length * size * 1.5 <= MAX_HEIGHT || size <= 40) break
    size *= 0.93
  }

  // Where the ink really is, with every line centred on x = 0
  const placed = lines.map((line, i) => {
    const ink = pen.measureText(line)
    const x = -ink.width / 2
    const y = i * size * 1.5
    return {
      line,
      x,
      y,
      left: x - ink.actualBoundingBoxLeft,
      right: x + ink.actualBoundingBoxRight,
      top: y - ink.actualBoundingBoxAscent,
      bottom: y + ink.actualBoundingBoxDescent,
    }
  })
  const inked = placed.filter((p) => p.line)
  const left = Math.min(...inked.map((p) => p.left)) - MARGIN
  const right = Math.max(...inked.map((p) => p.right)) + MARGIN
  const top = Math.min(...inked.map((p) => p.top)) - MARGIN
  const bottom = Math.max(...inked.map((p) => p.bottom)) + MARGIN

  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(right - left)
  canvas.height = Math.ceil(bottom - top)
  const ctx = canvas.getContext('2d')
  ctx.font = pen.font
  ctx.fillStyle = INK
  for (const { line, x, y } of inked) ctx.fillText(line, x - left, y - top)
  return canvas
}
