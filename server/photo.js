// A photograph as it may be kept: what the phone wrote into the file, such as where it was taken, is cut out. The page
// draws each photograph anew and so leaves it out already, but someone can send one without the page.

const two = (words, at) => words.charCodeAt(at) * 256 + words.charCodeAt(at + 1)

/** base64 of a JPEG → the same without its notes, or null if it is no whole JPEG */
export function cleanPhoto(photo) {
  let words
  try {
    words = atob(photo)
  } catch {
    return null
  }
  if (two(words, 0) !== 0xffd8) return null
  let kept = words.slice(0, 2)
  let at = 2
  while (at + 4 <= words.length) {
    const mark = two(words, at)
    const end = at + 2 + two(words, at + 2)
    if (mark < 0xffc0 || mark >= 0xffff || end < at + 4 || end > words.length) return null
    // From here on the picture itself, to its last mark; anything hung on behind is left off
    if (mark === 0xffda) {
      const last = words.lastIndexOf('\xff\xd9')
      return last < end ? null : btoa(kept + words.slice(at, last + 2))
    }
    // Only what a picture needs: its size (APP0), colours (APP2 and APP14) and tables. Notes are in APP1, APP3… and FFFE
    const note = (mark >= 0xffe0 && mark <= 0xffef && ![0xffe0, 0xffe2, 0xffee].includes(mark)) || mark === 0xfffe
    if (!note) kept += words.slice(at, end)
    at = end
  }
  return null
}
