import { useLayoutEffect, useRef } from 'react'
import CowElephant from './CowElephant.jsx'
import dancer from './assets/about-dancer.png'
import Lotus from './Lotus.jsx'
import { moreBelow } from './moreBelow.js'

const SMALLEST = 13.5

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
      <img className="figure" src={dancer} alt="" />
      <article className="about-text intro" ref={box} tabIndex={0} aria-label="அறிமுகம்" onScroll={(e) => moreBelow(e.currentTarget)}>
        <h1>அறிமுகம்</h1>
        <div className="poems">
          <figure className="verse">
            <blockquote>
              “வம்பு உலாம் சோலை மா மதிள் தஞ்சை
              <br />
              மாமணிக்கோயிலே வணங்கி”
            </blockquote>
            <figcaption>
              என்கிறார் திருமங்கை ஆழ்வார்
              <Lotus />
            </figcaption>
          </figure>
          <figure className="verse">
            <blockquote>“இஞ்சி சூழ் தஞ்சை”</blockquote>
            <figcaption>
              <span>
                மதில் சூழ்ந்த தஞ்சை <span>என்கிறது திருவிசைப்பா</span>
              </span>
              <Lotus />
            </figcaption>
          </figure>
        </div>
        <div className="intro-words">
          <p>
            இப்படி அழகான மதில்கள் சூழ்ந்த தஞ்சையை அடிப்படையாகக் கொண்டு இயங்கும் தஞ்சாவூர் வானியல் மற்றும் அறிவியல்
            கழகத்தின் ஒரு பிரிவுதான் மதில். இந்த தளம் தமிழ், வரலாறு, வளர்ச்சி, சமூகம், தொழில்நுட்பம் போன்ற பல்வேறு
            சிந்தனைகளை உள்ளடக்கிய பாதையில் பயணிக்கும் ஒரு இணைய அமைப்பு.
          </p>
          <p>
            {/* Hidden for now: அறம் எங்களின் முதலாகும், / அறிவியல் தொழில்நுட்பம் எங்களின் மூலதனமாகும். */}
            எங்கள் முயற்சிக்கு ஊக்கமாகவும் உறுதுணையாகவும் இருக்கும் அனைவரையும் வணங்குகிறோம்
          </p>
          <p className="about-thanks">நன்றி</p>
          <p className="about-club">மதில், தஞ்சாவூர் வானியல் மற்றும் அறிவியல் கழகத்தின் ஒரு பிரிவு</p>
        </div>
      </article>
    </div>
  )
}
