import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import BasedOn from './BasedOn.jsx'
import { SideLamp } from './HangingLamp.jsx'
import Lotus from './Lotus.jsx'
import { moreBelow } from './moreBelow.js'

const STEPS = [
  ['விண்டோஸ் (Windows)', 'பதிவிறக்கிய கோப்பின் மேல் வலது சொடுக்கு செய்து, “Install” என்பதைத் தேர்வு செய்க'],
  ['மேக் (Mac)', 'பதிவிறக்கிய கோப்பை இருமுறை சொடுக்கித் திறந்து, “Install” பொத்தானை அழுத்துக'],
]

/**
 * The font is not given out for now: the button only says "soon".
 * To give it out again, make this a link:
 * <a className="download" href={`${import.meta.env.BASE_URL}RaviBalur-Regular.ttf`} download="RaviBalur-Regular.ttf">
 */
function DownloadButton() {
  const [soon, setSoon] = useState(false)

  useEffect(() => {
    if (!soon) return
    const timer = setTimeout(() => setSoon(false), 2000)
    return () => clearTimeout(timer)
  }, [soon])

  return (
    <button type="button" className="download" onClick={() => setSoon(true)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3v12M7 10.5l5 5 5-5M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
      </svg>
      <span aria-live="polite">{soon ? 'விரைவில்' : 'பதிவிறக்கம் செய்ய'}</span>
    </button>
  )
}

const WHO =
  'தஞ்சைப் பெரிய கோவிலின் கல்வெட்டுகளை வெட்டுவித்தவர் யார் என்பதை, அங்குள்ள ஒரு கல்வெட்டே ' +
  'சொல்கிறது. அருமொழிதேவ வளநாட்டு வேளூர்க் கூற்றத்துச் சாத்தங்குடியைச் சேர்ந்த இரவி பாளூர், இராஜராஜ ' +
  'சோழனின் குதிரைச் சேவகர்களில் ஒருவர். “உடையார் கோயிலில் கல்லில் எழுத்து வெட்டுவிக்கின்ற” என்று ' +
  'அக்கல்வெட்டு அவரைக் குறிப்பிடுகிறது. அவரது நினைவாகவே இந்த எழுத்துருவுக்கு “இரவி பாளூர்” என்று ' +
  'பெயரிட்டோம்.'

/**
 * Places where a long word may go on in the next line, as in Tamil books: between two
 * letters, with at least three before it and two after, and never before a dotted one.
 */
function breakable(text) {
  return text.replace(/[\u0b85-\u0bd7]+/g, (word) => {
    const letters = word.match(/[\u0b85-\u0bb9][\u0bbe-\u0bd7]*/g) ?? [word]
    return letters
      .map((letter, i) => (i > 2 && i < letters.length - 2 && !letter.endsWith('\u0bcd') ? '\u00ad' : '') + letter)
      .join('')
  })
}

export default function DownloadPage() {
  const box = useRef(null)
  const [install, setInstall] = useState(false)

  useLayoutEffect(() => {
    const look = () => box.current && moreBelow(box.current)
    look()
    document.fonts.ready.then(look)
    document.fonts.addEventListener('loadingdone', look)
    window.addEventListener('resize', look)
    return () => {
      document.fonts.removeEventListener('loadingdone', look)
      window.removeEventListener('resize', look)
    }
  }, [])

  return (
    <div className="about">
      <SideLamp />
      <section
        className="about-text download-text"
        ref={box}
        tabIndex={0}
        aria-label="இரவி பாளூர் எழுத்துரு"
        onScroll={(e) => moreBelow(e.currentTarget)}
      >
        <h1>இரவி பாளூர் எழுத்துரு</h1>
        <blockquote className="carved">
          உடையார் கோயிலில் கல்லில் எழுத்து வெட்டுவிக்கின்ற …{' '}
          <mark>
            <Lotus />
            இரவி பாளூர்
            <Lotus />
          </mark>
        </blockquote>
        {/* Both lie in the same place, so nothing moves when they change */}
        <div className="pages" id="font-pages">
          <div className="who" data-away={install ? '' : undefined}>
            <h2>யார் இந்த இரவி பாளூர்?</h2>
            <p>{breakable(WHO)}</p>
            <BasedOn />
          </div>
          <div className="install" data-away={install ? undefined : ''}>
            <h2>நிறுவுவது எப்படி? (How to install)</h2>
            <dl>
              {STEPS.map(([device, step]) => (
                <div key={device}>
                  <dt>{device}</dt>
                  <dd>{step}</dd>
                </div>
              ))}
            </dl>
            <p>நிறுவிய பின், எழுத்துருப் பட்டியலில் “Ravi Balur” என்ற பெயரில் இருக்கும்</p>
          </div>
        </div>
        <div className="actions">
          <DownloadButton />
          <button type="button" className="how" aria-controls="font-pages" onClick={() => setInstall(!install)}>
            {install ? 'யார் இவர்?' : 'நிறுவுவது எப்படி?'}
          </button>
          <a className="how manual" href={`${import.meta.env.BASE_URL}RaviBalur-Font-Manual.pdf`} target="_blank" rel="noopener">
            எழுத்துரு கையேடு (PDF)
          </a>
        </div>
      </section>
    </div>
  )
}
