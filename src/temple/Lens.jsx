import { Badge, Peek } from './Picture.jsx'
import { flat, unflat } from './ground.js'
import { RISE, layOut } from './lens.js'

const NONE = []

/** A round glass over the map, `size` wide: these inscriptions closer by, each on its place and to be chosen */
export default function Lens({ stones, size, pictures, onChoose, onClose }) {
  const { middle, z, places, rounds } = layOut(
    stones.map(({ at }) => {
      const [x, y] = flat(at)
      return { x, y }
    }),
    size,
  )
  return (
    <div className="lens" style={{ width: size, height: size }} role="group" aria-label={`${stones.length} கல்வெட்டுகள்`}>
      <span className="lens-glass">
        {/* The map's middle is the lens's, the places stand a little lower */}
        <Peek at={unflat([middle[0], middle[1] - RISE / 2 / (256 * 2 ** z)])} close={z} marks={NONE} />
      </span>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {places.map(([x, y], i) => (
          <g key={stones[i].id}>
            {/* One that had to move aside is tied to its place */}
            {Math.hypot(rounds[i][0] - x, rounds[i][1] + RISE - y) > 4 && <path d={`M${x} ${y}L${rounds[i].join(' ')}`} />}
            <circle cx={x} cy={y} r="3" />
          </g>
        ))}
      </svg>
      {stones.map((stone, i) => (
        <button key={stone.id} type="button" className="lens-stone" aria-label={stone.name} style={{ left: rounds[i][0], top: rounds[i][1] }} onClick={() => onChoose(stone)}>
          <Badge {...pictures(stone)} point />
        </button>
      ))}
      <button type="button" className="map-shut" aria-label="மூடுக" onClick={onClose}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 7l10 10M17 7L7 17" />
        </svg>
      </button>
    </div>
  )
}
