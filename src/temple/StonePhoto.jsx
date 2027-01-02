import { useEffect, useState } from 'react'
import { ask } from './store.js'
import Zoom from './Zoom.jsx'

// Those already fetched, by inscription and by when the photograph was last changed
const had = new Map()

/** The photograph of an inscription, and under it, as the last line, whose it is */
export default function StonePhoto({ place }) {
  const key = `${place.id} ${place.picture.seen}`
  const [src, setSrc] = useState(had.get(key))
  const [failed, setFailed] = useState(false)
  const [large, setLarge] = useState(false)
  useEffect(() => {
    if (src) return
    let open = true
    ask(`places/${place.id}/photo`).then(({ ok, data }) => {
      if (ok) had.set(key, `data:image/jpeg;base64,${data.photo}`)
      if (!open) return
      if (ok) setSrc(had.get(key))
      else setFailed(true)
    })
    return () => {
      open = false
    }
  }, [key])
  const alt = `${place.name}, கல்வெட்டின் படம்`
  return (
    <figure className="map-photo">
      {src ? (
        <button type="button" aria-label="படத்தைப் பெரிதாகக் காண்க" onClick={() => setLarge(true)}>
          <img src={src} alt={alt} draggable={false} onContextMenu={(event) => event.preventDefault()} />
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />
          </svg>
        </button>
      ) : (
        <p role="status">{failed ? 'படத்தைத் திறக்க முடியவில்லை' : 'படம் வருகிறது…'}</p>
      )}
      <figcaption>படம்: {place.picture.credit}</figcaption>
      {large && <Zoom src={src} alt={alt} credit={place.picture.credit} onClose={() => setLarge(false)} />}
    </figure>
  )
}
