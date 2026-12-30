// Where the phone is. Nothing of it is kept or sent anywhere.

const FRESH = 20000
// Beside high walls a phone may be this many metres off, over what it says itself
const SPARE = 12
const VAGUE = 60

/** Metres between two places */
export function apart([lat, lon], [otherLat, otherLon]) {
  const metres = 111195
  return Math.hypot((lat - otherLat) * metres, (lon - otherLon) * metres * Math.cos((lat * Math.PI) / 180))
}

/** Latitude and longitude as maps give them: 10.78322, 79.13189 or 10°46'59.6"N 79°07'54.8"E. Null if it is neither */
export function readCoordinates(text) {
  const parts = [...text.matchAll(/(-?\d+(?:\.\d+)?)\s*[°º]\s*(?:(\d+(?:\.\d+)?)\s*['′’]\s*)?(?:(\d+(?:\.\d+)?)\s*(?:["″”]|'')\s*)?([NSEW])?/gi)]
  const found = parts.length
    ? parts.map(([, d, m = 0, s = 0, side = '']) => (Number(d) + m / 60 + s / 3600) * (/[SW]/i.test(side) ? -1 : 1))
    : (text.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
  if (found.length !== 2) return null
  let [lat, lon] = found
  // Written the other way round: no place in or around India has these numbers in this order
  if (lat > 66 && lat < 100 && lon > 0 && lon < 38) [lat, lon] = [lon, lat]
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  return [lat, lon].map((n) => Number(n.toFixed(6)))
}

/** Follows the phone. `best()` gives the surest of the last readings, waiting a while for the first; null if there is none */
export function follow() {
  let readings = []
  let refused = !navigator.geolocation
  let wake = []
  const tell = () => {
    wake.forEach((go) => go())
    wake = []
  }
  const watch = refused
    ? null
    : navigator.geolocation.watchPosition(
        ({ coords }) => {
          const now = Date.now()
          readings = [...readings.filter((r) => now - r.time < FRESH), { at: [coords.latitude, coords.longitude], off: coords.accuracy, time: now }]
          tell()
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) refused = true
          tell()
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
      )
  const surest = () => {
    const now = Date.now()
    return readings.filter((r) => now - r.time < FRESH).sort((a, b) => a.off - b.off)[0] ?? null
  }
  return {
    async best(wait) {
      const end = Date.now() + wait
      while (!refused && !surest() && Date.now() < end) {
        await new Promise((go) => {
          wake.push(go)
          setTimeout(go, end - Date.now())
        })
      }
      return surest()
    },
    stop() {
      if (watch !== null) navigator.geolocation.clearWatch(watch)
      tell()
    },
  }
}

/** The marked inscriptions the phone may be standing at, nearest first */
export function nearby(places, here) {
  if (!here || here.off > VAGUE) return []
  const reach = SPARE + Math.min(here.off, 25)
  return places
    .filter((p) => p.at)
    .map((place) => ({ place, far: apart(place.at, here.at) }))
    .filter(({ far }) => far <= reach)
    .sort((a, b) => a.far - b.far)
    .map(({ place }) => place)
}
