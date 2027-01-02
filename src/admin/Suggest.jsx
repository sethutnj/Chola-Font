import { DYNASTIES, KING_NAMES } from '../temple/kin.js'

// What may be picked instead of typed, so that an inscription finds its king on the map
export const SUGGEST = { dynasty: DYNASTIES, king: KING_NAMES }

export default function Suggest() {
  return Object.entries(SUGGEST).map(([key, names]) => (
    <datalist key={key} id={`all-${key}`}>
      {names.map((name) => (
        <option key={name} value={name} />
      ))}
    </datalist>
  ))
}
