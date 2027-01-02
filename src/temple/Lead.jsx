import { useState } from 'react'
import { codeOf } from './number.js'
import { hasStore } from './store.js'

// With a server behind the site the short address works too: /mathil270101
const linkOf = ({ id, no }) => (no && hasStore() ? `${location.origin}/${codeOf(no)}` : `${location.href.split('#')[0]}#/map/${no ? codeOf(no) : id}`)

/** The way to the inscription by the phone's own map, and its link to send to others */
export default function Lead({ place, shared }) {
  const [says, setSays] = useState('')
  const share = async () => {
    const link = linkOf(place)
    try {
      if (navigator.share) return await navigator.share({ title: `${place.name} – மதில்`, url: link })
      await navigator.clipboard.writeText(link)
      setSays('இணைப்பு நகலெடுக்கப்பட்டது')
    } catch (error) {
      // Closed again without choosing anyone
      if (error.name === 'AbortError') return
      // Browsers copy and share only on a safe address
      window.prompt('இந்த இணைப்பை நகலெடுக்க', link)
    }
  }
  if (!place.at && !shared) return null
  return (
    <div className="map-lead">
      {place.at && (
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${place.at.join('%2C')}`} target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.500l9.500 9.500-9.500 9.500L2.500 12zM9 15v-3.500h6M12.800 9l2.500 2.500-2.500 2.500" />
          </svg>
          வழி <i>காண்க</i>
        </a>
      )}
      {shared && (
        <button type="button" onClick={share}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 15V3M7.500 7L12 2.500 16.500 7M5 11v9h14v-9" />
          </svg>
          பகிர்க
        </button>
      )}
      <span role="status">{says}</span>
    </div>
  )
}
