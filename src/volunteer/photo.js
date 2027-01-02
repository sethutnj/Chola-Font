const LONGEST = 1600
// What the server takes, in letters of base64
const MOST = 440_000

/**
 * A picture file as a smaller JPEG in base64, or null if it is no picture. It is drawn anew, so that what the
 * phone wrote into the file, such as where it was taken, does not go along.
 */
export async function readPhoto(file) {
  const address = URL.createObjectURL(file)
  try {
    const picture = new Image()
    picture.src = address
    await picture.decode()
    const canvas = document.createElement('canvas')
    for (let side = LONGEST; side > 500; side *= 0.8) {
      const by = Math.min(1, side / Math.max(picture.naturalWidth, picture.naturalHeight))
      canvas.width = Math.max(1, Math.round(picture.naturalWidth * by))
      canvas.height = Math.max(1, Math.round(picture.naturalHeight * by))
      const brush = canvas.getContext('2d')
      brush.fillStyle = '#fff'
      brush.fillRect(0, 0, canvas.width, canvas.height)
      brush.drawImage(picture, 0, 0, canvas.width, canvas.height)
      for (const quality of [0.84, 0.72, 0.6]) {
        const [kind, words] = canvas.toDataURL('image/jpeg', quality).split(',')
        if (kind.includes('jpeg') && words.length <= MOST) return words
      }
    }
    return null
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(address)
  }
}
