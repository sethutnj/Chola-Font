// Where the phone is. Nothing of it is kept or sent anywhere.

const FRESH = 20000
// Beside high walls a phone may be this many metres off, over what it says itself
const SPARE = 15
// Indoors and by walls phones often give 65; what is vaguer than this tells nothing
const MOST = 65
export const VAGUE = 100

/** Metres between two places */
export function apart([lat, lon], [otherLat, otherLon]) {
  const metres = 111195
  return Math.hypot((lat - otherLat) * metres, (lon - otherLon) * metres * Math.cos((lat * Math.PI) / 180))
}

export const metres = (far) => (far < 1000 ? `${Math.round(far)} மீ` : `${far < 10000 ? (far / 1000).toFixed(1) : Math.round(far / 1000)} கி.மீ`)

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

/** Follows the phone, calling `tell` whenever something new is known of its place */
export function follow(tell) {
  let readings = []
  let refused = !navigator.geolocation
  let wake = []
  const news = () => {
    wake.forEach((go) => go())
    wake = []
    tell()
  }
  const came = ({ coords }) => {
    const now = Date.now()
    readings = [...readings.filter((r) => now - r.time < FRESH), { at: [coords.latitude, coords.longitude], off: coords.accuracy, time: now }]
    refused = false
    news()
  }
  const failed = (error) => {
    if (error.code === error.PERMISSION_DENIED) refused = true
    news()
  }
  const fresh = () => readings.filter((r) => Date.now() - r.time < FRESH)
  // A phone lying still may tell its place only once, so its last word holds until it says otherwise
  const here = () => fresh().sort((a, b) => a.off - b.off)[0] ?? readings.at(-1) ?? null
  const ask = () => navigator.geolocation?.getCurrentPosition(came, failed, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 })
  const watch = navigator.geolocation?.watchPosition(came, failed, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 })
  return {
    here,
    refused: () => refused,
    /** The place now: asked for anew if the last word is old, and waited for a while */
    async best(wait) {
      if (!fresh().length) ask()
      const end = Date.now() + (readings.length ? Math.min(wait, 2500) : wait)
      while (!refused && !fresh().length && Date.now() < end) {
        await new Promise((go) => {
          wake.push(go)
          setTimeout(go, end - Date.now())
        })
      }
      return here()
    },
    stop() {
      if (watch !== undefined) navigator.geolocation.clearWatch(watch)
      tell = () => {}
      news()
    },
  }
}

/** Every marked inscription with its distance from the phone in metres, nearest first */
export const distances = (places, here) =>
  places
    .filter((p) => p.at)
    .map((place) => ({ place, far: apart(place.at, here.at) }))
    .sort((a, b) => a.far - b.far)

/** The marked inscriptions the phone may be standing at, nearest first */
export function nearby(places, here) {
  if (!here || here.off > VAGUE) return []
  const reach = SPARE + Math.min(here.off, MOST)
  return distances(places, here)
    .filter(({ far }) => far <= reach)
    .map(({ place }) => place)
}
