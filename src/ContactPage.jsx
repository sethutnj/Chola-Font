import temple from './assets/temple.svg?url'
import templePhone from './assets/temple-phone.svg?url'

const LINKS = [
  {
    name: 'அழைக்க',
    text: '96008 88370',
    href: 'tel:+919600888370',
    icon: (
      <path d="M6.5 3H4.6A1.6 1.6 0 0 0 3 4.7C3.5 13.3 10.7 20.5 19.3 21a1.6 1.6 0 0 0 1.7-1.6v-3.2l-4.7-1.6-2 2.3a14 14 0 0 1-6.2-6.2l2.3-2L8.8 3z" />
    ),
  },
  {
    name: 'மின்னஞ்சல்',
    text: 'thanjavurastroclub@gmail.com',
    href: 'mailto:thanjavurastroclub@gmail.com',
    icon: (
      <>
        <rect x="2.5" y="5" width="19" height="14" rx="2" />
        <path d="m3 6.5 9 7 9-7" />
      </>
    ),
  },
  {
    name: 'இன்ஸ்டாகிராம்',
    text: '@thanjavurastroclub',
    href: 'https://www.instagram.com/thanjavurastroclub/',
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
    text: 'ஃபேஸ்புக் பக்கம்',
    href: 'https://www.facebook.com/profile.php?id=100090343041201',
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
        <source media="(max-width: 559px)" srcSet={templePhone} />
        <img className="temple" src={temple} alt="" />
      </picture>
      <section className="about-text contact-text">
        <h1>தொடர்பு</h1>
        <p className="contact-club">தஞ்சாவூர் வானியல் மற்றும் அறிவியல் கழகம்</p>
        <p>உங்கள் கருத்துகளை எங்களிடம் தெரிவியுங்கள்</p>
        <ul className="contact-links">
          {LINKS.map(({ name, text, href, icon }) => {
            const site = href.startsWith('https:')
            return (
              <li key={href}>
                <a
                  href={href}
                  aria-label={`${name}: ${text}`}
                  target={site ? '_blank' : undefined}
                  rel={site ? 'noopener noreferrer' : undefined}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {icon}
                  </svg>
                  <span>{text}</span>
                </a>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
