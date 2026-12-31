import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import BasedOn from './BasedOn.jsx'
import { moreBelow } from './moreBelow.js'
import ScatteredLetters from './ScatteredLetters.jsx'
import { countDownload } from './temple/store.js'
import { text } from './texts.js'
import WritingLetter from './WritingLetter.jsx'

const STEPS = [
  ['விண்டோஸ் (Windows)', 'download.windows'],
  ['மேக் (Mac)', 'download.mac'],
]

/**
 * The font is not given out for now: the button only says "soon".
 * To give it out again, make this a link:
 * <a className="download" href={`${import.meta.env.BASE_URL}RaviBalur-Regular.ttf`} download="RaviBalur-Regular.ttf">
 * and count it as 'font', a new name in FILES of pages.js
 */
function DownloadButton() {
  const [soon, setSoon] = useState(false)

  useEffect(() => {
    if (!soon) return
    const timer = setTimeout(() => setSoon(false), 2000)
    return () => clearTimeout(timer)
  }, [soon])

  const press = () => {
    if (!soon) countDownload('asked')
    setSoon(true)
  }

  return (
    <button type="button" className="download" onClick={press}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3v12M7 10.5l5 5 5-5M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
      </svg>
      <span aria-live="polite">{soon ? 'விரைவில்' : 'பதிவிறக்கம் செய்ய'}</span>
    </button>
  )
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
      <WritingLetter />
      <ScatteredLetters />
      <section
        className="about-text download-text"
        ref={box}
        tabIndex={0}
        aria-label={text('download.title')}
        onScroll={(e) => moreBelow(e.currentTarget)}
      >
        <h1>{text('download.title')}</h1>
        <WritingLetter small />
        {/* Both lie in the same place, so nothing moves when they change */}
        <div className="pages" id="font-pages">
          <div className="who" data-away={install ? '' : undefined}>
            <h2>{text('download.who')}</h2>
            <p>{text('download.story')}</p>
            <BasedOn />
          </div>
          <div className="install" data-away={install ? undefined : ''}>
            <h2>{text('download.how')}</h2>
            <dl>
              {STEPS.map(([device, step]) => (
                <div key={device}>
                  <dt>{device}</dt>
                  <dd>{text(step)}</dd>
                </div>
              ))}
            </dl>
            {text('download.after') && <p>{text('download.after')}</p>}
          </div>
        </div>
        <div className="actions">
          <DownloadButton />
          <button type="button" className="how" aria-controls="font-pages" onClick={() => setInstall(!install)}>
            {install ? 'யார் இவர்?' : 'நிறுவுவது எப்படி?'}
          </button>
          <a className="how manual" href={`${import.meta.env.BASE_URL}RaviBalur-Font-Manual.pdf`} target="_blank" rel="noopener" onClick={() => countDownload('manual')}>
            எழுத்துரு கையேடு (PDF)
          </a>
        </div>
      </section>
    </div>
  )
}
