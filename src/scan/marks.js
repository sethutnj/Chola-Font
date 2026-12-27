// Marked pictures, kept on this phone only until they are downloaded as a file.
// One record: { id, made, photo (Blob), width, height, letters: [{ box, text, guess, row, dot, gap }], text, guess }

function open() {
  return new Promise((done, fail) => {
    const ask = indexedDB.open('madhil-marks', 1)
    ask.onupgradeneeded = () => ask.result.createObjectStore('marks', { keyPath: 'id', autoIncrement: true })
    ask.onsuccess = () => done(ask.result)
    ask.onerror = () => fail(ask.error)
  })
}

async function use(mode, work) {
  const db = await open()
  try {
    return await new Promise((done, fail) => {
      const deal = db.transaction('marks', mode)
      const ask = work(deal.objectStore('marks'))
      // Only when all is written, not merely asked for
      deal.oncomplete = () => done(ask.result)
      deal.onerror = deal.onabort = () => fail(deal.error)
    })
  } finally {
    db.close()
  }
}

export const allMarks = () => use('readonly', (store) => store.getAll())
export const keepMark = (mark) => use('readwrite', (store) => store.put(mark))
export const dropMark = (id) => use('readwrite', (store) => store.delete(id))

const asText = (blob) =>
  new Promise((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result)
    reader.onerror = () => fail(reader.error)
    reader.readAsDataURL(blob)
  })

// Everything in one file; put together in pieces, as many pictures make a long text
export async function marksFile(marks) {
  const pieces = ['{"format":"madhil-marks","version":1,"items":[']
  for (const [i, { photo, ...rest }] of marks.entries()) {
    pieces.push((i ? ',' : '') + JSON.stringify({ ...rest, photo: await asText(photo) }))
  }
  pieces.push(']}')
  return new Blob(pieces, { type: 'application/json' })
}
