import { useEffect, useState } from 'react'
import BasedOn from './BasedOn.jsx'
import cow from './assets/about-cow.png'
import figure from './assets/about-1.png'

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

export default function DownloadPage() {
  return (
    <div className="about">
      <img className="cow" src={cow} alt="" />
      <img className="figure" src={figure} alt="" />
      <section className="about-text download-text">
        <h1>இரவி பாளூர் எழுத்துரு</h1>
        <BasedOn />
        <DownloadButton />
        <div className="install">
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
      </section>
    </div>
  )
}
