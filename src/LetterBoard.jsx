const VOWELS = [...'அஆஇஈஉஊஎஏஐஒஓஔஃ']
const CONSONANTS = [...'கஙசஞடணதநபமயரலவழளறன']
const GRANTHA = [...'ஜஷஸஹ', 'க்ஷ', 'ஸ்ரீ']
// The dot first, then the plain letter, then the vowel signs in order
const SIGNS = ['\u0bcd', '', '\u0bbe', '\u0bbf', '\u0bc0', '\u0bc1', '\u0bc2', '\u0bc6', '\u0bc7', '\u0bc8', '\u0bca', '\u0bcb', '\u0bcc']

// ஸ்ரீ is one letter of its own, so it is not split into ஸ் and ரீ
const LAST_LETTER = /([\u0b95-\u0bb9])[\u0bbe-\u0bcd]{0,2}$/

/**
 * Chola letters to tap, each with today's letter under it.
 * `before` is the text up to the caret. `onType(letters, remove)` puts letters
 * there after taking away `remove` characters; `onClear` empties the line.
 */
export default function LetterBoard({ before, empty, onType, onClear, onClose }) {
  const last = before.endsWith('ஸ்ரீ') ? null : before.match(LAST_LETTER)
  const base = last ? last[1] : 'க'

  const key = (letter, press) => (
    <button key={letter} type="button" className="key" aria-label={letter} onClick={press}>
      <b aria-hidden="true">{letter}</b>
      <small aria-hidden="true">{letter}</small>
    </button>
  )

  return (
    // Pressing a letter must not take the caret out of the typing line
    <section className="board" aria-label="எழுத்துப் பலகை" onMouseDown={(e) => e.preventDefault()}>
      <h2>உயிர்</h2>
      <div className="keys">{VOWELS.map((v) => key(v, () => onType(v, 0)))}</div>
      {/* Two groups on computers; on phones and tablets they run on as one */}
      <div className="consonants">
        <h2>உயிர்மெய்</h2>
        <div className="keys">{CONSONANTS.map((c) => key(c, () => onType(c, 0)))}</div>
        <h2>கிரந்தம்</h2>
        <div className="keys grantha">{GRANTHA.map((c) => key(c, () => onType(c, 0)))}</div>
      </div>
      <h2>{base} வரிசை</h2>
      <div className="keys forms">
        {SIGNS.map((sign) => key(base + sign, () => onType(base + sign, last ? last[0].length : 0)))}
      </div>
      <div className="board-actions">
        <button type="button" onClick={() => onType(' ', 0)}>இடைவெளி</button>
        <button type="button" disabled={!before} onClick={() => onType('', 1)}>நீக்கு</button>
        <button type="button" className="board-clear" disabled={empty} onClick={onClear}>எல்லாம் நீக்கு</button>
        <button type="button" className="board-close" onClick={onClose}>முடிந்தது</button>
      </div>
    </section>
  )
}
