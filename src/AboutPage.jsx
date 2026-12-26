import { useLayoutEffect, useRef } from 'react'
import CowElephant from './CowElephant.jsx'
import dancer from './assets/about-dancer.png'
import figure from './assets/about-1.png'

const SMALLEST = 13.5

// Fade the last lines while there is more to read below
function hint(el) {
  el.classList.toggle('more', el.scrollHeight - el.clientHeight - el.scrollTop > 4)
}

export default function AboutPage() {
  const box = useRef(null)

  // Pick the largest letters that let the whole text fit on one screen
  useLayoutEffect(() => {
    const fit = () => {
      const el = box.current
      if (!el) return
      let size = Math.min(30, Math.max(18, window.innerWidth * 0.0165))
      el.style.fontSize = `${size}px`
      while (el.scrollHeight > el.clientHeight && size > SMALLEST) {
        size = Math.max(SMALLEST, size - 0.5)
        el.style.fontSize = `${size}px`
      }
      hint(el)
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
      <img className="dancer" src={dancer} alt="" decoding="sync" />
      <CowElephant />
      <img className="figure" src={figure} alt="" />
      <article className="about-text" ref={box} tabIndex={0} aria-label="அறிமுகம்" onScroll={(e) => hint(e.currentTarget)}>
        <h1>அறிமுகம்</h1>
        <blockquote>
          “மணிநீரும் மண்ணும் மலையும் அணிநிழற்
          <br />
          காடும் உடைய தரண்”.
        </blockquote>
        <p>
          தெளிந்த நீர், மண், மலை, நிழல் தரும் மரங்கள் இவை அனைத்தும் உடையதே மதில் என்கின்றார் வள்ளுவர். அதுபோல இந்த
          தளமும் தமிழ், வரலாறு, வளர்ச்சி, சமூகம், தொழில்நுட்பம் போன்ற பல்வேறு சிந்தனைகளை உள்ளடக்கிய பாதையில்
          பயணிக்கும் ஒரு இணைய அமைப்பு.
        </p>
        <p>
          அறம் எங்களின் முதலாகும்,
          <br />
          அறிவியல் தொழில்நுட்பம் எங்களின் மூலதனமாகும். எங்கள் முயற்சிக்கு ஊக்கமாகவும் உறுதுணையாகவும் இருக்கும்
          அனைவரையும் வணங்குகிறோம்
        </p>
        <p className="about-thanks">நன்றி</p>
        <p className="about-club">மதில், தஞ்சாவூர் வானியல் மற்றும் அறிவியல் கழகத்தின் ஒரு பிரிவு</p>
      </article>
    </div>
  )
}
