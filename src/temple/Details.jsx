import { bigYear, CHOLAS, GROUPS, isChola, onlyDetails, tagsOf } from '../details.js'

const LINES = {
  place: (
    <>
      <path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  writing: <path d="M5 20h14M7 16l8-11 3 2-8 11-4 1z" />,
  book: <path d="M12 7c-2-2-5-2-8-2v13c3 0 6 0 8 2 2-2 5-2 8-2V5c-3 0-6 0-8 2zM12 7v13" />,
  others: <path d="M9 15l6-6M8 12l-2 2a3 3 0 0 0 4 4l2-2M16 12l2-2a3 3 0 0 0-4-4l-2 2" />,
}
const Line = ({ name }) => (
  <svg className="map-line" viewBox="0 0 24 24" aria-hidden="true">
    {LINES[name]}
  </svg>
)

/** Whether there is something for the card, and something besides it */
export function known({ about, by, more }, mates) {
  const all = onlyDetails(more)
  const inCard = [...GROUPS.find(({ name }) => name === 'time').fields.map(([key]) => key), 'tags']
  return [inCard.some((key) => all[key]), Boolean(about || by || mates.length || Object.keys(all).some((key) => !inCard.includes(key)))]
}

/**
 * All that is known of an inscription: its king and time, its story, and the rest to be opened. mates: others of its temple.
 * only: 'card' for the king and the tags, 'rest' for what is left; else all of it
 */
export default function Details({ place, mates, onOpen, only }) {
  const more = onlyDetails(place.more)
  const [card, rest] = [only !== 'rest', only !== 'card']
  const year = bigYear(more)
  const rule = [more.reign && `ஆட்சி ஆண்டு ${more.reign}`, !year && more.year].filter(Boolean).join(' · ')
  const tags = tagsOf(more)
  const groups = GROUPS.filter(({ name }) => name !== 'time')
    .map((group) => ({ ...group, fields: group.fields.filter(([key]) => more[key]) }))
    .filter(({ fields }) => fields.length)
  return (
    <div className="map-details">
      {card && (more.king || more.dynasty || rule || year) && (
        <div className="map-time">
          <div className="map-king">
            {year && (
              <p>
                <small>பொது ஆண்டு</small>
                <b>{year}</b>
              </p>
            )}
            <div>
              {more.king && more.dynasty && <small>{more.dynasty}</small>}
              {(more.king || more.dynasty) && <strong>{more.king || more.dynasty}</strong>}
              {rule && <small>{rule}</small>}
            </div>
          </div>
          {year && isChola(more, year) && <Years year={year} />}
        </div>
      )}
      {rest && place.about && <p>{place.about}</p>}
      {rest && groups.map(({ name, label, fields }, i) => (
        <details key={name} open={!i}>
          <summary>
            <Line name={name} />
            {label[0]}
          </summary>
          <dl>
            {fields.map(([key, title]) => (
              <div key={key}>
                <dt>{title}</dt>
                <dd>{more[key]}</dd>
              </div>
            ))}
          </dl>
        </details>
      ))}
      {rest && mates.length > 0 && (
        <details>
          <summary>
            <Line name="others" />
            இதே கோயிலின் மற்ற கல்வெட்டுகள்
          </summary>
          {mates.map((mate) => (
            <button key={mate.id} type="button" onClick={() => onOpen(mate)}>
              {mate.name}
            </button>
          ))}
        </details>
      )}
      {card && tags.length > 0 && (
        <div className="map-tags">
          <small>சிறப்புச் சொற்கள்</small>
          <ul aria-label="சிறப்புச் சொற்கள்">
            {tags.map((tag, i) => (
              <li key={i}>{tag}</li>
            ))}
          </ul>
        </div>
      )}
      {rest && place.by && <p className="map-by">தகவல் அளித்தவர்: {place.by}</p>}
    </div>
  )
}

/** The time of the Cholas from end to end, and this inscription in it */
function Years({ year }) {
  const x = 6 + (308 * (year - CHOLAS[0])) / (CHOLAS[1] - CHOLAS[0])
  return (
    <svg className="map-years" viewBox="0 0 320 34" role="img" aria-label={`சோழர் காலம் ${CHOLAS.join(' - ')}. இந்தக் கல்வெட்டு: ${year}`}>
      <rect x="6" y="7" width="308" height="5" rx="2.5" />
      <rect className="is-past" x="6" y="7" width={Math.max(x - 6, 5)} height="5" rx="2.5" />
      <circle cx={x} cy="9.5" r="5.5" />
      <text x="6" y="29">
        {CHOLAS[0]}
      </text>
      <text x="314" y="29" textAnchor="end">
        {CHOLAS[1]}
      </text>
    </svg>
  )
}
