// Inscriptions so near one another that their rounds would cover each other: which ones join into one round with their
// number, and where each stands in the lens that opens over them. Places are those of the flat map, 0 to 1

const ROUND = 46
/** On the map, the rounds join when their middles are nearer than this many points */
const TOUCH = ROUND * 0.8
/** More than these do not fit into a lens; the map goes closer instead */
export const FITS = 9
const WORLD = 256
// Closer than this nothing of the temple would be left to see
const CLOSEST = 20.4

/** Groups of two and more among the marks [{ id, x, y }], when the whole world is this many points wide: [{ key, ids, x, y }] */
export function joined(marks, world) {
  const groups = []
  for (const mark of marks) {
    const near = groups.find(({ x, y }) => Math.hypot(x - mark.x, y - mark.y) * world < TOUCH)
    if (!near) {
      groups.push({ all: [mark], x: mark.x, y: mark.y })
      continue
    }
    near.all.push(mark)
    near.x += (mark.x - near.x) / near.all.length
    near.y += (mark.y - near.y) / near.all.length
  }
  return groups
    .filter(({ all }) => all.length > 1)
    .map(({ all, x, y }) => {
      const ids = all.map(({ id }) => id).sort()
      return { key: ids.join(' '), ids, x, y }
    })
}

/** How far above its place a lens stands, its beam in between */
export const ABOVE = 40

/** How wide a lens is on a map this high */
export const lensSize = (high) => (high < 700 ? 172 : 216)

// In the lens the rounds are a little smaller; each stands above its place
const SMALL = 38
export const RISE = 25

/**
 * The lens, `size` wide, over these marks [{ x, y }]: the middle and nearness of its map, and for each mark its place
 * [x, y] in the lens and where its round stands. Rounds that would still touch move apart
 */
export function layOut(marks, size) {
  const middle = ['x', 'y'].map((of) => (Math.min(...marks.map((m) => m[of])) + Math.max(...marks.map((m) => m[of]))) / 2)
  const far = Math.max(...marks.map(({ x, y }) => Math.hypot(x - middle[0], y - middle[1])))
  const room = size / 2 - SMALL / 2 - 8
  // A round stands higher than its place, so the places keep off the edge by that as well
  const z = Math.min(CLOSEST, Math.log2((room - RISE / 2) / Math.max(far, 1e-12) / WORLD))
  const world = WORLD * 2 ** z
  const down = RISE / 2
  const places = marks.map(({ x, y }) => [size / 2 + (x - middle[0]) * world, size / 2 + down + (y - middle[1]) * world])
  const rounds = places.map(([x, y]) => [x, y - RISE])
  for (let turn = 0; turn < 200; turn++) {
    let calm = true
    for (let i = 0; i < rounds.length; i++) {
      for (let j = 0; j < i; j++) {
        let [dx, dy] = [rounds[i][0] - rounds[j][0], rounds[i][1] - rounds[j][1]]
        const apart = Math.hypot(dx, dy)
        if (apart >= SMALL + 1) continue
        calm = false
        // Two on the very same place part in a direction of their own
        if (apart < 0.01) [dx, dy] = [Math.cos(i * 2.4), Math.sin(i * 2.4)]
        else [dx, dy] = [dx / apart, dy / apart]
        const by = (SMALL + 2 - apart) / 2
        rounds[i][0] += dx * by
        rounds[i][1] += dy * by
        rounds[j][0] -= dx * by
        rounds[j][1] -= dy * by
      }
    }
    for (const round of rounds) {
      const [dx, dy] = [round[0] - size / 2, round[1] - size / 2]
      const out = Math.hypot(dx, dy)
      if (out <= room) continue
      round[0] = size / 2 + (dx * room) / out
      round[1] = size / 2 + (dy * room) / out
    }
    if (calm) break
  }
  return { middle, z, places, rounds }
}
