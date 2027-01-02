// Whether this visitor may be counted. Who switched it off on the privacy page, or asks every site so, is not
const KEY = 'madhil-not-counted'

/** The browser itself asks not to be followed */
export const asksNot = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1'

let off = false
try {
  off = localStorage.getItem(KEY) !== null
} catch {}
export const switchedOff = () => off
export function switchOff(next) {
  off = next
  try {
    if (next) localStorage.setItem(KEY, '1')
    else localStorage.removeItem(KEY)
  } catch {}
}
export const mayCount = () => !off && !asksNot()

let first = true
/** What goes along with a view: the other site one came from only with the first */
export function aboutVisit() {
  let source
  try {
    const from = first && document.referrer && new URL(document.referrer)
    if (from && from.host !== window.location.host) source = from.hostname
  } catch {}
  first = false
  return { screen: `${window.screen.width}x${window.screen.height}`, language: navigator.language, touch: navigator.maxTouchPoints > 1, source }
}
