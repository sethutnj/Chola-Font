// Every inscription has an id of its own, given once and never again to another: mathil270101 is the first that came in
// January 2027. `no` is its digits: year, month, and the running number of that month

/** As it is shown, and as it stands in a link */
export const codeOf = (no) => `mathil${no}`

/** The digits in what someone typed or followed: mathil270101, 270101, மதில் 270101. Null if it is none */
export const readCode = (text) => text.trim().match(/^(?:மதில்|ma[dt]hil)?[\s#-]*(\d{6,8})$/i)?.[1] ?? null

/** The short address of an inscription leads to it on the map: /mathil270101. Null for any other path */
export function shortLink(path) {
  const no = path.match(/^\/mathil(\d{6,8})\/?$/i)?.[1]
  return no ? `/#/map/${codeOf(no)}` : null
}
