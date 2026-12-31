import { useCallback, useEffect, useRef } from 'react'

// A part of a video or picture as plain points, no longer than `side`
export function points(source, [x, y, w, h], side) {
  const scale = Math.min(1, side / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * scale))
  canvas.height = Math.max(1, Math.round(h * scale))
  const pen = canvas.getContext('2d', { willReadFrequently: true })
  pen.drawImage(source, x, y, w, h, 0, 0, canvas.width, canvas.height)
  return { canvas, image: pen.getImageData(0, 0, canvas.width, canvas.height) }
}

// Reading carved stone is slow: several share it, each with its own line to the reader
const MOST = 4
function startHelpers(reader) {
  const lines = []
  const helpers = Array.from({ length: Math.max(1, Math.min(MOST, (navigator.hardwareConcurrency ?? 2) - 1)) }, () => {
    const helper = new Worker(new URL('./helper.js', import.meta.url), { type: 'module' })
    const { port1, port2 } = new MessageChannel()
    helper.onerror = () => reader.postMessage({ lost: true })
    helper.postMessage(null, [port1])
    lines.push(port2)
    return helper
  })
  reader.postMessage({}, lines)
  return helpers
}

// Hands pictures to the reader and gets back what it found, or null.
// `careful` takes longer; `only` reads nothing but inscriptions and says why (`kind`);
// `near` are the inscriptions at this place, { id, text }: `which` is the one the letters fit best, if any;
// `saved` are all the site keeps, wherever they are: `spotted` is the one the letters tell for certain, if any
export function useReader() {
  const worker = useRef(null)
  const helpers = useRef([])
  const waiting = useRef(new Map())
  useEffect(() => {
    const jobs = waiting.current
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
    w.onmessage = ({ data }) => {
      jobs.get(data.id)?.(data.failed ? null : data)
      jobs.delete(data.id)
    }
    w.onerror = () => {
      jobs.forEach((done) => done(null))
      jobs.clear()
    }
    worker.current = w
    return () => {
      w.terminate()
      helpers.current.forEach((h) => h.terminate())
      helpers.current = []
      jobs.clear()
    }
  }, [])
  const next = useRef(0)
  return useCallback(
    (image, { careful = false, only = false, near = [], saved = [] } = {}) =>
      new Promise((done) => {
        const id = ++next.current
        waiting.current.set(id, done)
        // Started with the first picture that is read with care
        if (careful && !helpers.current.length) helpers.current = startHelpers(worker.current)
        worker.current.postMessage({ id, careful, only, near, saved, image: { width: image.width, height: image.height, data: image.data } }, [
          image.data.buffer,
        ])
      }),
    [],
  )
}
