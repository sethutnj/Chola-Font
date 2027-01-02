import { text } from './texts.js'
import tasc from './assets/tasc-logo.png'
import temple from './assets/temple.svg?url'
import templePhone from './assets/temple-phone.svg?url'

const LINKS = [
  {
    name: 'மின்னஞ்சல்',
    text: 'contact.email',
    icon: (
      <>
        <rect x="2.5" y="5" width="19" height="14" rx="2" />
        <path d="m3 6.5 9 7 9-7" />
      </>
    ),
  },
  {
    name: 'இன்ஸ்டாகிராம்',
    text: 'contact.insta',
    link: 'contact.instaLink',
    icon: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4.2" />
        <path d="M17.2 6.8h.01" />
      </>
    ),
  },
  {
    name: 'ஃபேஸ்புக்',
    text: 'contact.face',
    link: 'contact.faceLink',
    icon: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <path d="M16 7.5h-1.3A2.2 2.2 0 0 0 12.5 9.7V21M9.5 13h6" />
      </>
    ),
  },
]

export default function ContactPage() {
  return (
    <div className="about">
      <picture>
        <source media="(width < 600px) and (orientation: portrait)" srcSet={templePhone} />
        <img className="temple" src={temple} alt="" />
      </picture>
      <section className="about-text contact-text">
        <h1>{text('contact.title')}</h1>
        <div className="contact-head">
          <img className="tasc" src={tasc} alt="" />
          <div>
            <p className="contact-club">{text('contact.club')}</p>
            {text('contact.words') && <p>{text('contact.words')}</p>}
          </div>
        </div>
        <ul className="contact-links">
          {LINKS.map(({ name, text: key, link, icon }) => {
            const site = Boolean(link)
            const shown = text(key)
            const href = site ? text(link) : `mailto:${shown}`
            return (
              <li key={key}>
                <a
                  href={href}
                  aria-label={`${name}: ${shown}`}
                  title={name}
                  target={site ? '_blank' : undefined}
                  rel={site ? 'noopener noreferrer' : undefined}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {icon}
                  </svg>
                  <span>{shown}</span>
                </a>
              </li>
            )
          })}
        </ul>
        <p className="policy-link">
          <a href="#/privacy">தனியுரிமைக் கொள்கை</a>
        </p>
      </section>
    </div>
  )
}
