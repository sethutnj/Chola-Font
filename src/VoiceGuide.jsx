import { useEffect, useRef } from 'react'

// On an iPhone or iPad no page can listen to Tamil, but Google's keyboard can.
// The names of the phone's own menus stay in English, as the phone shows them.
export default function VoiceGuide({ onClose, onType }) {
  const box = useRef(null)
  useEffect(() => box.current.showModal(), [])

  return (
    <dialog
      ref={box}
      className="voice-guide"
      aria-labelledby="voice-guide-title"
      onClose={onClose}
      onClick={(e) => e.target === box.current && box.current.close()}
    >
      <div>
        <h2 id="voice-guide-title">பேசித் தட்டச்சு செய்ய</h2>
        <button type="button" className="guide-close" aria-label="மூடு" onClick={() => box.current.close()}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <ol>
          <li>
            <a href="https://apps.apple.com/app/id1091700242" target="_blank" rel="noreferrer">Gboard</a> விசைப்பலகையை நிறுவுக
          </li>
          <li>
            Settings › General › Keyboard › Keyboards › Add New Keyboard: Gboard சேர்த்து, Allow Full Access தருக
          </li>
          <li>Gboard செயலியில் Languages பகுதியில் தமிழைச் சேர்க்க</li>
          <li>இங்கே தட்டச்சு செய்யும்போது உலக உருண்டைக் குறியால் Gboard-க்கு மாறி, அதன் ஒலிவாங்கியைத் தட்டிப் பேசுக</li>
        </ol>
        <p>உங்கள் குரல் Google சேவைக்குச் செல்லும்</p>
        <button
          type="button"
          className="guide-type"
          onClick={() => {
            box.current.close()
            // In the same tap, or an iPhone does not bring up its keyboard
            onType()
          }}
        >
          தட்டச்சு செய்க
        </button>
      </div>
    </dialog>
  )
}
