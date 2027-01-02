import { mayCount } from '../counting.js'
import { KNOWN } from './known.js'
import { allPlaces } from './places.js'

/** Whether a database stands behind the site: its server marks the page. Plain hosting has none. */
export const hasStore = () => 'store' in document.documentElement.dataset

/** An answer of the server: { ok, status, data }. Status 0: it could not be reached. */
export async function ask(path, method = 'GET', body) {
  try {
    const got = await fetch(`api/${path}`, {
      method,
      headers: body && { 'content-type': 'application/json' },
      body: body && JSON.stringify(body),
    })
    return { ok: got.ok, status: got.status, data: await got.json().catch(() => null) }
  } catch {
    return { ok: false, status: 0, data: null }
  }
}

/** Counts a download in the site's own database, where there is one */
export const countDownload = (file) => {
  if (hasStore() && mayCount()) ask('downloads', 'POST', { file })
}

/** The inscriptions the scan page may show: the approved ones, or what this browser has */
export async function readPlaces() {
  if (!hasStore()) return allPlaces()
  const { ok, data } = await ask('places')
  return ok ? data : KNOWN
}

export const failure = ({ status }) => {
  if (status === 0) return 'இணைப்பு இல்லை. சற்றுப் பின் முயலுக'
  if (status === 429) return 'பல முறை முயன்றுவிட்டீர்கள். சற்று நேரம் கழித்து முயலுக'
  if (status === 409) return 'இதை வேறொருவர் இப்போது மாற்றியுள்ளார். மீண்டும் திறந்து பார்க்க'
  if (status === 404) return 'இந்தக் கல்வெட்டு இப்போது இல்லை'
  if (status === 413) return 'வாசகம் மிக நீளமாக உள்ளது'
  return 'சேமிக்க முடியவில்லை. மீண்டும் முயலுக'
}
