import { useEffect, useRef, useState } from 'react'

/** The photograph a volunteer sent along, to hold beside the words */
export default function Photo({ w, place, call, onGone }) {
  const [words, setWords] = useState(null)
  const [failed, setFailed] = useState(false)
  const large = useRef(null)
  useEffect(() => {
    let open = true
    call(`admin/places/${place.id}/photo`).then((got) => {
      if (!open) return
      if (got.ok) setWords(got.data.photo)
      else setFailed(true)
    })
    return () => {
      open = false
    }
  }, [place.id])
  const drop = async () => {
    if (!window.confirm(w.sureDropPhoto)) return
    const got = await call(`admin/places/${place.id}/photo`, 'DELETE')
    if (got.ok || got.status === 404) onGone()
    else setFailed(true)
  }
  const address = words && `data:image/jpeg;base64,${words}`
  return (
    <div className="ad-photo">
      <span className="ad-soft">{w.photo}</span>
      {failed && <p className="ad-wrong">{w.failed}</p>}
      {address && (
        <button type="button" aria-label={w.larger} onClick={() => large.current.showModal()}>
          <img src={address} alt={w.photo} />
        </button>
      )}
      <div>
        <span className="ad-soft">{place.photo.train ? w.mayTrain : w.notTrain}</span>
        {address && (
          <a href={address} download={`${place.name}.jpg`}>
            {w.keepPhoto}
          </a>
        )}
        <button type="button" className="ad-drop" onClick={drop}>
          {w.dropPhoto}
        </button>
      </div>
      {address && (
        <dialog ref={large} onClick={() => large.current.close()}>
          <img src={address} alt={w.photo} />
        </dialog>
      )}
    </div>
  )
}
