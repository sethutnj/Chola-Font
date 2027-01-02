import { useState } from 'react'
import { readPhoto } from './photo.js'

/** One photograph of the inscription, which visitors see only if an admin shows it. photo: { words, train } or null */
export default function PhotoField({ photo, onPhoto }) {
  const [says, setSays] = useState('')
  const take = async (event) => {
    const [file] = event.target.files
    // The same file may be chosen again
    event.target.value = ''
    if (!file) return
    setSays('படம் தயாராகிறது…')
    const words = await readPhoto(file)
    setSays(words ? '' : 'இந்தக் கோப்பைப் படமாகத் திறக்க முடியவில்லை')
    if (words) onPhoto({ words, train: photo?.train ?? false })
  }
  return (
    <div className="vo-photo">
      <p className="ad-soft">கல்வெட்டின் படம் (விருப்பம்). நிர்வாகி சரிபார்த்த பின் உங்கள் பெயருடன் தளத்தில் தோன்றலாம். நீங்கள் எடுத்த படத்தை மட்டும் சேர்க்கவும்.</p>
      {photo && <img src={`data:image/jpeg;base64,${photo.words}`} alt="நீங்கள் சேர்த்த படம்" />}
      <div>
        <label className="vo-take">
          <input type="file" accept="image/*" onChange={take} />
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 8h3l2-3h6l2 3h3v11H4zM15.500 13a3.500 3.500 0 1 1-7 0 3.500 3.500 0 0 1 7 0z" />
          </svg>
          {photo ? 'வேறு படம்' : 'படம் சேர்க்க'}
        </label>
        {photo && (
          <button type="button" onClick={() => onPhoto(null)}>
            படத்தை நீக்குக
          </button>
        )}
      </div>
      {photo && (
        <label className="vo-train">
          <input type="checkbox" checked={photo.train} onChange={(event) => onPhoto({ ...photo, train: event.target.checked })} />
          தளத்தின் கல்வெட்டு வாசிப்பைப் பயிற்றுவிக்கவும் இந்தப் படத்தைப் பயன்படுத்தலாம்
        </label>
      )}
      <p role="status">{says}</p>
    </div>
  )
}
