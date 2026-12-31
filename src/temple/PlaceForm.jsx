import { useState } from 'react'
import { readCoordinates } from './near.js'

/**
 * One inscription: its place as coordinates, its words, and who told of it.
 * onSave gives back what went wrong, if anything. `free`: the place and the name may be left out.
 */
export default function PlaceForm({ first, saveAs = 'சேமிக்க', free = false, onSave, onDrop, onLeave }) {
  const [name, setName] = useState(first.name)
  const [where, setWhere] = useState(first.at?.join(', ') ?? '')
  const [text, setText] = useState(first.text)
  const [about, setAbout] = useState(first.about)
  const [by, setBy] = useState(first.by ?? '')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const at = readCoordinates(where)
  const wrong = where.trim() && !at
  const ready = !busy && !wrong && (free || (at && by.trim())) && name.trim() && text.trim()

  const save = async () => {
    setBusy(true)
    setNote('')
    const wrongly = await onSave({ ...first, name: name.trim(), text: text.trim(), about: about.trim(), by: by.trim(), at })
    if (!wrongly) return
    setNote(wrongly)
    setBusy(false)
  }

  return (
    <div className="marking-panel">
      <label>
        கல்வெட்டின் பெயர்
        <input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      </label>
      <label>
        ஆயத்தொலைவுகள் (அட்சரேகை, தீர்க்கரேகை)
        <input
          value={where}
          onChange={(e) => setWhere(e.target.value)}
          placeholder="10.78322, 79.13189"
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <label>
        கல்வெட்டு வாசகம்
        <textarea value={text} rows={4} maxLength={20000} spellCheck={false} onChange={(e) => setText(e.target.value)} />
      </label>
      <label>
        விளக்கம்
        <textarea value={about} rows={3} maxLength={5000} spellCheck={false} onChange={(e) => setAbout(e.target.value)} />
      </label>
      <label>
        தகவல் அளித்தவர் பெயர் (தளத்தில் தோன்றும்)
        <input value={by} maxLength={80} onChange={(e) => setBy(e.target.value)} autoComplete="name" />
      </label>
      <p className="marking-note temple-says" role="status">
        {note || (wrong ? 'இரண்டு எண்களும் வேண்டும். எடுத்துக்காட்டு: 10.78322, 79.13189' : '')}
      </p>
      <div className="scan-tools">
        <button type="button" className="scan-main" disabled={!ready} onClick={save}>
          {saveAs}
        </button>
        <button type="button" onClick={onLeave}>
          வெளியேறு
        </button>
        {onDrop && (
          <button type="button" onClick={onDrop}>
            நீக்கு
          </button>
        )}
      </div>
    </div>
  )
}
