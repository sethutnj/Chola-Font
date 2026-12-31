import { KNOWN } from './known.js'

// Marks made on this phone are kept only here, and stand before the ones that came with the site.
const KEY = 'madhil-places'

function own() {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(kept) ? kept.filter((p) => p?.id && typeof p.text === 'string') : []
  } catch {
    return []
  }
}

export function allPlaces() {
  const mine = new Map(own().map((p) => [p.id, p]))
  const known = KNOWN.map((p) => ({ ...p, ...mine.get(p.id), known: true }))
  return [...known, ...[...mine.values()].filter((p) => !KNOWN.some((k) => k.id === p.id))]
}

/** False when the browser cannot keep it */
export function keepPlace({ known: _, ...place }) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...own().filter((p) => p.id !== place.id), place]))
    return true
  } catch {
    return false
  }
}

export function dropPlace(id) {
  try {
    localStorage.setItem(KEY, JSON.stringify(own().filter((p) => p.id !== id)))
  } catch {
    // Nothing was kept then either
  }
}

export const placesFile = (places) =>
  new Blob([JSON.stringify({ format: 'madhil-places', version: 1, items: places.map(({ known: _, ...p }) => p) }, null, 1)], {
    type: 'application/json',
  })
