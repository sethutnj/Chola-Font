import { Fragment, useLayoutEffect, useRef } from 'react'
import CowElephant from './CowElephant.jsx'
import figure from './assets/about-1.png'
import Lotus from './Lotus.jsx'
import { moreBelow } from './moreBelow.js'
import { linesOf, text } from './texts.js'

const SMALLEST = 13.5

// Its lines, each on its own
const broken = (key) =>
  linesOf(key).map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line}
    </Fragment>
  ))

export default function AboutPage() {
  const box = useRef(null)

  // Pick the largest letters that let the whole text fit on one screen
  useLayoutEffect(() => {
    const fit = () => {
      const el = box.current
      if (!el) return
      const { innerWidth: width, innerHeight: height } = window
      let size = Math.min(30, Math.max(18, width * (width < height ? 0.026 : 0.0165)))
      el.style.fontSize = `${size}px`
      while (el.scrollHeight > el.clientHeight && size > SMALLEST) {
        size = Math.max(SMALLEST, size - 0.5)
        el.style.fontSize = `${size}px`
      }
      moreBelow(el)
    }
    fit()
    document.fonts.ready.then(fit)
    document.fonts.addEventListener('loadingdone', fit)
    window.addEventListener('resize', fit)
    return () => {
      document.fonts.removeEventListener('loadingdone', fit)
      window.removeEventListener('resize', fit)
    }
  }, [])

  return (
    <div className="about">
      <CowElephant />
      <img className="figure" src={figure} alt="" />
      <article className="about-text intro" ref={box} tabIndex={0} aria-label="அறிமுகம்" onScroll={(e) => moreBelow(e.currentTarget)}>
        <h1>{text('about.title')}</h1>
        <div className="poems">
          <figure className="verse">
            <blockquote>{broken('about.verse1')}</blockquote>
            <figcaption>
              {text('about.by1')}
              <Lotus />
            </figcaption>
          </figure>
          <figure className="verse">
            <blockquote>{broken('about.verse2')}</blockquote>
            <figcaption>
              <span>
                {text('about.means2')} <span>{text('about.by2')}</span>
              </span>
              <Lotus />
            </figcaption>
          </figure>
        </div>
        <div className="intro-words">
          <p>{broken('about.words1')}</p>
          {/* Hidden for now: அறம் எங்களின் முதலாகும், / அறிவியல் தொழில்நுட்பம் எங்களின் மூலதனமாகும். */}
          {text('about.words2') && <p>{broken('about.words2')}</p>}
          {text('about.thanks') && <p className="about-thanks">{text('about.thanks')}</p>}
          {text('about.club') && <p className="about-club">{text('about.club')}</p>}
        </div>
      </article>
    </div>
  )
}
