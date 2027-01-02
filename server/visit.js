// What is kept of one visit, and nothing more: the privacy page (src/PrivacyPage.jsx) tells it in the same words.
// The address of the visitor is never among it

/** For how many days a visit is kept */
export const KEPT = 365

const BROWSERS = [
  // Apps that show pages themselves, before the browser they are made of
  ['Instagram', /Instagram[ /]?(\d+)?/], ['Facebook', /FBA[NV]\/|FB_IAB/], ['WhatsApp', /WhatsApp/],
  ['Samsung Internet', /SamsungBrowser\/(\d+)/], ['Opera', /(?:OPR|OPiOS|OPT)\/(\d+)/], ['Edge', /(?:Edg|EdgA|EdgiOS)\/(\d+)/],
  ['UC Browser', /UCBrowser\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/(\d+).*Safari/],
]
const SYSTEMS = [
  ['iOS', /(?:iPhone|iPad|iPod).*? OS (\d+)/], ['Android', /Android (\d+)/], ['Windows', /Windows NT/], ['ChromeOS', /CrOS/], ['macOS', /Mac OS X/], ['Linux', /Linux/],
]
const named = (list, agent) => {
  for (const [name, mark] of list) {
    const got = agent.match(mark)
    if (got) return got[1] ? `${name} ${got[1]}` : name
  }
  return ''
}
const short = (value, most) => (typeof value === 'string' ? value.replace(/[\p{C}<>]/gu, '').trim().slice(0, most) : '')
const fits = (value, shape) => (typeof value === 'string' && shape.test(value) ? value : '')

/**
 * agent: what the browser calls itself. told: what the page tells { screen, language, source, touch }.
 * place: { country, region, city }, guessed by Cloudflare from the connection
 */
export function visitOf(agent, told, place) {
  const all = short(agent, 400)
  // An iPad calls itself a Mac, but a Mac has no touch screen
  const pad = /iPad/.test(all) || (/Macintosh/.test(all) && told?.touch === true)
  const phone = /iPhone|iPod|Mobi/.test(all)
  return {
    browser: /bot\b|crawl|spider|headless/i.test(all) ? 'Bot' : named(BROWSERS, all),
    system: pad && /Macintosh/.test(all) ? 'iPadOS' : named(SYSTEMS, all),
    device: !all ? '' : pad || (/Android/.test(all) && !phone) ? 'tablet' : phone ? 'phone' : 'computer',
    screen: fits(told?.screen, /^\d{2,5}x\d{2,5}$/),
    language: fits(told?.language, /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8}){0,3}$/),
    source: fits(told?.source, /^(?=.{1,100}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/),
    country: fits(place?.country, /^[A-Z]{2}$/),
    region: short(place?.region, 60),
    city: short(place?.city, 60),
  }
}
export const PARTS = ['browser', 'system', 'device', 'screen', 'language', 'source', 'country', 'region', 'city']
