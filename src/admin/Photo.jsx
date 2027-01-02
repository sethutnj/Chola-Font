import { useEffect, useRef, useState } from 'react'
import { readPhoto } from '../volunteer/photo.js'
import { wentWrong } from './words.js'

/** The photograph of an inscription: an admin adds it or looks at the one that came along, and decides whether visitors see it */
export default function Photo({ w, place, call, onPhoto }) {
  const { photo } = place
  const [words, setWords] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [credit, setCredit] = useState(photo?.credit ?? '')
  const large = useRef(null)
  const path = `admin/places/${place.id}/photo`
  useEffect(() => {
    if (!photo || words) return
    let open = true
    call(path).then((got) => {
      if (!open) return
      if (got.ok) setWords(got.data.photo)
      else setNote(wentWrong(w, got))
    })
    return () => {
      open = false
    }
  }, [place.id])

  const send = async (method, body) => {
    setBusy(true)
    setNote('')
    const got = await call(path, method, body)
    setBusy(false)
    if (got.ok) {
      onPhoto(got.data.photo)
      setCredit(got.data.photo?.credit ?? '')
    } else setNote(got.status === 507 ? w.photoFull : wentWrong(w, got))
    return got.ok
  }
  const add = async (event) => {
    const [file] = event.target.files
    event.target.value = ''
    if (!file || (photo && !window.confirm(w.sureNewPhoto))) return
    const read = await readPhoto(file)
    if (!read) return setNote(w.noPicture)
    if (await send('POST', { photo: read })) setWords(read)
  }
  const drop = async () => {
    if (window.confirm(w.sureDropPhoto) && (await send('DELETE'))) setWords(null)
  }
  const show = (shown) => send('PUT', { credit: credit.trim(), shown })

  const address = words && `data:image/jpeg;base64,${words}`
  const named = credit.trim() !== ''
  return (
    <div className="ad-photo">
      <span className="ad-soft">{w.photo}</span>
      {address && (
        <button type="button" aria-label={w.larger} onClick={() => large.current.showModal()}>
          <img src={address} alt={w.photo} />
        </button>
      )}
      {photo && (
        <>
          <label className="ad-field">
            <span>{w.credit}</span>
            <input
              value={credit}
              maxLength={120}
              lang="ta"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setCredit(event.target.value)}
              // Not the inscription's own form
              onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
            />
          </label>
          <p className="ad-soft">{photo.shown ? (place.approved ? w.photoShown : w.photoLater) : named ? w.photoHidden : w.needCredit}</p>
          <div className="ad-photo-acts">
            {!photo.shown && (
              <button type="button" className="ad-gold" disabled={busy || !named} onClick={() => show(true)}>
                {w.showPhoto}
              </button>
            )}
            {photo.shown && credit.trim() !== photo.credit && (
              <button type="button" className="ad-gold" disabled={busy || !named} onClick={() => show(true)}>
                {w.saveCredit}
              </button>
            )}
            {photo.shown && (
              <button type="button" disabled={busy} onClick={() => show(false)}>
                {w.hidePhoto}
              </button>
            )}
          </div>
        </>
      )}
      <div>
        {photo && <span className="ad-soft">{photo.train ? w.mayTrain : w.notTrain}</span>}
        <label className="ad-take">
          <input type="file" accept="image/*" disabled={busy} onChange={add} />
          {photo ? w.newPhoto : w.addPhoto}
        </label>
        {address && (
          <a href={address} download={`${place.name}.jpg`}>
            {w.keepPhoto}
          </a>
        )}
        {photo && (
          <button type="button" className="ad-drop" disabled={busy} onClick={drop}>
            {w.dropPhoto}
          </button>
        )}
      </div>
      <p className="ad-wrong" role="status">
        {note}
      </p>
      {address && (
        <dialog ref={large} onClick={() => large.current.close()}>
          <img src={address} alt={w.photo} />
        </dialog>
      )}
    </div>
  )
}
