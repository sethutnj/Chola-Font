// What the site keeps: the inscriptions, the words of the pages, who is logged in, how much is looked at, and a record
// of every change. It speaks to its database the way Cloudflare's D1 is spoken to; on the Mac, mac.js answers the same way.
import { onlyDetails, wrongDetails } from '../src/details.js'
import { FIELDS } from '../src/texts.js'
import { newKey, openHalf, ring } from './alert.js'
import { NO, NUMBER_ALL } from './schema.js'
import { KEPT, PARTS as OF_VISIT } from './visit.js'

const HOURS = 8
// A photograph is at most this many letters of base64, about 340 kB, kept in parts of this size
const PHOTO = 460_000
const PART = 60_000
// All photographs together stay well below what the free database holds
const PARTS = 6000
const now = () => new Date().toISOString()
export const url64 = (bytes) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
export const random = (bytes) => url64(crypto.getRandomValues(new Uint8Array(bytes)))
export async function short(words) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(words))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** What is wrong with an inscription that was sent, or null. Only these fields are ever kept. */
export function problem(p, { needsPlace = true, needsName = true } = {}) {
  const words = (value, most, needed) => typeof value === 'string' && value.length <= most && (!needed || value.trim() !== '')
  if (!p || typeof p !== 'object' || Array.isArray(p)) return 'shape'
  if (!words(p.name, 120, true)) return 'name'
  if (!words(p.text, 20000, true)) return 'text'
  if (!words(p.about, 5000, false)) return 'about'
  if (!words(p.by, 80, needsName)) return 'by'
  if (p.more !== undefined && wrongDetails(p.more)) return 'more'
  if (p.at === null && !needsPlace) return null
  const [lat, lon] = Array.isArray(p.at) && p.at.length === 2 ? p.at : []
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return 'at'
  return null
}

/** What is wrong with a photograph that was sent, or null: a JPEG in base64, as the page makes it */
export const wrongPhoto = (photo) =>
  typeof photo === 'string' && photo.length <= PHOTO && photo.length % 4 === 0 && /^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo) ? null : 'photo'

/** auth: how this place checks a password: { check(name, given): whether it is right } */
const daysAgo = (days) => new Date(Date.now() - days * 86400e3).toISOString()

export function makeStore(db, auth) {
  const ask = (sql, ...values) => db.prepare(sql).bind(...values)
  const all = async (sql, ...values) => (await ask(sql, ...values).all()).results
  const one = async (sql, ...values) => (await all(sql, ...values))[0]

  const out = ({ lat, lon, approved, hidden, photo, credit, shown, more, ...p }) => ({
    ...p,
    more: JSON.parse(more),
    at: lat === null ? null : [lat, lon],
    approved: approved === 1,
    ...(hidden !== undefined && { hidden: hidden === 1 }),
    // For the admins: whether there is a photograph, whether the reader may learn from it, whose it is and whether visitors see it.
    // Until an admin writes another name, it is of whoever sent the inscription
    ...(photo !== undefined && { photo: photo === null ? null : { train: photo === 1, credit: credit ?? p.by, shown: shown === 1 } }),
  })
  // Hidden: put away by an admin, not just come in
  const HIDDEN = "p.approved = 0 AND EXISTS (SELECT 1 FROM log l WHERE l.place = p.id AND l.action = 'hidden') AS hidden"
  const FULL = `SELECT p.*, ${HIDDEN}, (SELECT train FROM photos WHERE place = p.id AND n = 0) AS photo, c.credit, c.shown, ${NO}
    FROM places p LEFT JOIN pictures c ON c.place = p.id LEFT JOIN numbers n ON n.place = p.id`
  const get = (id) => one(`${FULL} WHERE p.id = ?`, id)
  const note = (admin, action, id, before = null) =>
    ask('INSERT INTO log VALUES (?, ?, ?, ?, ?)', now(), admin, action, id, before && JSON.stringify(before))
  const insert = (id, p, approved) => {
    const time = now()
    return ask(
      'INSERT INTO places (id, name, lat, lon, text, about, by, approved, made, changed, more) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      id, p.name.trim(), p.at?.[0] ?? null, p.at?.[1] ?? null, p.text.trim(), p.about.trim(), p.by.trim(), approved, time, time, JSON.stringify(onlyDetails(p.more)),
    )
  }
  const number = () => ask(NUMBER_ALL)
  const photoParts = (id, photo, train) =>
    (photo.match(new RegExp(`.{1,${PART}}`, 'g')) ?? []).map((part, n) => ask('INSERT INTO photos VALUES (?, ?, ?, ?)', id, n, part, Number(train)))
  const DECIDE =
    'INSERT INTO pictures VALUES (?, ?, ?, ?) ON CONFLICT (place) DO UPDATE SET credit = excluded.credit, shown = excluded.shown, changed = excluded.changed'
  const texts = async () =>
    Object.fromEntries((await all('SELECT key, value FROM texts')).filter(({ key }) => FIELDS.has(key)).map(({ key, value }) => [key, value]))

  return {
    /** Counts a try; false once there were more than `most` within the time. Many at once are counted too. */
    async may(what, who, most, ms) {
      const time = Date.now()
      const { n } = await one(
        `INSERT INTO tries VALUES (?1, 1, ?2) ON CONFLICT (key) DO UPDATE SET
          n = CASE WHEN ends < ?3 THEN 1 ELSE n + 1 END, ends = CASE WHEN ends < ?3 THEN ?2 ELSE ends END RETURNING n`,
        await short(`${what} ${who}`), time + ms, time,
      )
      return n <= most
    },
    forget: async (what, who) => {
      await ask('DELETE FROM tries WHERE key = ? OR ends < ?', await short(`${what} ${who}`), Date.now()).run()
    },

    // ---- Admins ----
    admins: () => all('SELECT name, made FROM admins ORDER BY name'),
    /** A new session token, or null. given: the password, or on Cloudflare what the browser made of it */
    async login(name, given) {
      if (!(await auth.check(name, given))) return null
      const token = random(32)
      await db.batch([
        ask('DELETE FROM sessions WHERE ends < ?', Date.now()),
        // Only its hash is kept: a copy of the database lets nobody in
        ask('INSERT INTO sessions VALUES (?, ?, ?)', await short(token), name, Date.now() + HOURS * 3600e3),
        note(name, 'login', null),
      ])
      return token
    },
    who: async (token) => (token && (await one('SELECT admin FROM sessions WHERE token = ? AND ends > ?', await short(token), Date.now()))?.admin) || null,
    logout: async (token) => {
      await ask('DELETE FROM sessions WHERE token = ?', await short(token)).run()
    },
    seconds: HOURS * 3600,

    // ---- Inscriptions ----
    published: async () =>
      (
        await all(
          `SELECT p.id, p.name, p.lat, p.lon, p.text, p.about, p.by, p.approved, p.more, ${NO}, c.credit AS whose, c.changed AS seen
            FROM places p LEFT JOIN numbers n ON n.place = p.id LEFT JOIN pictures c ON c.place = p.id AND c.shown = 1 WHERE p.approved = 1 ORDER BY p.made, p.rowid`,
        )
      ).map(({ whose, seen, ...p }) => ({ ...out(p), ...(whose !== null && { picture: { credit: whose, seen } }) })),
    all: async () => (await all(`${FULL} ORDER BY p.made DESC, p.rowid DESC`)).map(out),
    waiting: async () => (await one('SELECT count(*) AS n FROM places WHERE approved = 0')).n,
    /** Its id, by which whoever sent it can ask what became of it, and its number */
    async send(p, photo, train = false) {
      const id = crypto.randomUUID()
      await db.batch([
        insert(id, p, 0),
        number(),
        note(null, 'sent', id),
        ...photoParts(id, photo ?? '', train),
      ])
      return { id, no: (await get(id)).no }
    },
    /** What became of the ones sent: 'waiting', 'approved' or 'no'. Nothing else of them is told */
    async became(ids) {
      const found = await all(`SELECT p.id, p.approved, ${HIDDEN} FROM places p WHERE p.id IN (${ids.map(() => '?').join()})`, ...ids)
      const one = (id) => found.find((p) => p.id === id)
      return Object.fromEntries(ids.map((id) => [id, !one(id) || one(id).hidden ? 'no' : one(id).approved ? 'approved' : 'waiting']))
    },

    // ---- Photographs ----
    roomForPhoto: async () => (await one('SELECT count(*) AS n FROM photos')).n < PARTS,
    photo: async (id) => (await all('SELECT part FROM photos WHERE place = ? ORDER BY n', id)).map(({ part }) => part).join('') || null,
    /** The one visitors may see, or null */
    async shownPhoto(id) {
      const may = await one('SELECT 1 FROM pictures c JOIN places p ON p.id = c.place WHERE c.place = ? AND c.shown = 1 AND p.approved = 1', id)
      return may ? this.photo(id) : null
    },
    /** One an admin adds, in place of any before. Visitors see it once it has a name and the admin shows it. Null if the inscription is gone */
    async addPhoto(admin, id, photo) {
      if (!(await one('SELECT 1 FROM places WHERE id = ?', id))) return null
      await db.batch([
        ask('DELETE FROM photos WHERE place = ?', id),
        ...photoParts(id, photo, false),
        ask(DECIDE, id, '', 0, now()),
        note(admin, 'photoNew', id),
      ])
      return out(await get(id)).photo
    },
    /** Whose it is, and whether visitors see it. Null if there is none */
    async showPhoto(admin, id, credit, shown) {
      if (!(await one('SELECT 1 FROM photos WHERE place = ? LIMIT 1', id))) return null
      await db.batch([ask(DECIDE, id, credit.trim(), Number(shown), now()), note(admin, shown ? 'photoShow' : 'photoHide', id)])
      return out(await get(id)).photo
    },
    async dropPhoto(admin, id) {
      if (!(await one('SELECT 1 FROM photos WHERE place = ? LIMIT 1', id))) return false
      await db.batch([ask('DELETE FROM photos WHERE place = ?', id), ask('DELETE FROM pictures WHERE place = ?', id), note(admin, 'photo', id)])
      return true
    },

    // ---- Telling the admins' devices ----
    async alertKey() {
      const kept = await one('SELECT key FROM alert')
      if (kept) return openHalf(kept.key)
      // Two at once: the first one stays
      await ask('INSERT INTO alert VALUES (1, ?) ON CONFLICT DO NOTHING', await newKey()).run()
      return openHalf((await one('SELECT key FROM alert')).key)
    },
    async addDevice(admin, endpoint) {
      await ask('INSERT INTO devices VALUES (?, ?, ?) ON CONFLICT (endpoint) DO UPDATE SET admin = excluded.admin', endpoint, admin, now()).run()
      // The oldest go: nobody has so many
      await ask('DELETE FROM devices WHERE admin = ? AND endpoint NOT IN (SELECT endpoint FROM devices WHERE admin = ? ORDER BY made DESC LIMIT 10)', admin, admin).run()
    },
    dropDevice: async (endpoint) => {
      await ask('DELETE FROM devices WHERE endpoint = ?', endpoint).run()
    },
    /** site: the address that answers for the message */
    async tell(site, send) {
      const devices = await all('SELECT endpoint FROM devices')
      if (!devices.length) return
      const { key } = await one('SELECT key FROM alert')
      await Promise.all(
        devices.map(async ({ endpoint }) => {
          const came = await ring(endpoint, key, site, send).catch(() => 'no')
          if (came === 'gone') await ask('DELETE FROM devices WHERE endpoint = ?', endpoint).run()
        }),
      )
    },
    /** One written by an admin */
    async add(admin, p, approved) {
      const id = crypto.randomUUID()
      await db.batch([insert(id, p, Number(approved)), number(), note(admin, 'added', id)])
      return out(await get(id))
    },
    /** The place after the change; null if it is gone, false if someone else changed it meanwhile */
    async change(admin, id, seen, { place, approved }) {
      const found = await get(id)
      if (!found) return null
      const { hidden, photo, credit, shown, no, ...before } = found
      if (before.changed !== seen) return false
      const p = place ?? out(before)
      // Never the same time twice, or two changes at once could not be told apart
      const time = now() > before.changed ? now() : new Date(Date.parse(before.changed) + 1).toISOString()
      // One that only waits can be hidden too
      const isNew = approved === undefined ? false : approved ? !before.approved : before.approved || !hidden
      const deeds = [place && 'edited', isNew && (approved ? 'approved' : 'hidden')].filter(Boolean)
      const [{ results }] = await db.batch([
        ask(
          `UPDATE places SET name = ?, lat = ?, lon = ?, text = ?, about = ?, by = ?, approved = ?, changed = ?, more = ?
            WHERE id = ? AND changed = ? RETURNING id`,
          p.name.trim(), p.at?.[0] ?? null, p.at?.[1] ?? null, p.text.trim(), p.about.trim(), p.by.trim(),
          approved === undefined ? before.approved : Number(approved), time,
          // A page opened before there were details sends none: they stay as they are
          p.more ? JSON.stringify(onlyDetails(p.more)) : before.more, id, seen,
        ),
        // Only if the change above was made
        ...deeds.map((deed) =>
          ask('INSERT INTO log SELECT ?, ?, ?, id, ? FROM places WHERE id = ? AND changed = ?', time, admin, deed, JSON.stringify(before), id, time),
        ),
      ])
      return results.length ? out(await get(id)) : false
    },
    async drop(admin, id) {
      const found = await get(id)
      if (!found) return false
      const { hidden, photo, credit, shown, no, ...before } = found
      // The words stay in the record, should it have been a mistake
      await db.batch([ask('DELETE FROM places WHERE id = ?', id), note(admin, 'deleted', id, before)])
      return true
    },

    // ---- Views ----
    /** visitor: the random number a browser was given. visit: what visitOf() made of it */
    async view(page, visitor, visit = {}) {
      const who = await short(visitor)
      await db.batch([
        ask('INSERT INTO views VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET times = times + 1', page, who),
        ask(`INSERT INTO visits (time, visitor, page, ${OF_VISIT.join(', ')}) VALUES (?, ?, ?, ${OF_VISIT.map(() => '?').join(', ')})`, now(), who, page, ...OF_VISIT.map((part) => visit[part] ?? '')),
        ask('DELETE FROM visits WHERE time < ?', daysAgo(KEPT)),
      ])
    },
    /** Takes away all that was kept of one browser */
    async forgetVisitor(visitor) {
      const who = await short(visitor)
      await db.batch(['views', 'downloads', 'visits'].map((table) => ask(`DELETE FROM ${table} WHERE visitor = ?`, who)))
    },
    /** The last `days` days: each day and hour, as they are in India, what the visitors came with, and the latest visits */
    async visits(days = 30, most = 100) {
      const since = daysAgo(days)
      const by = Object.fromEntries(
        await Promise.all(
          ['country', 'city', 'browser', 'system', 'device', 'language', 'source', 'screen'].map(async (part) => [
            part,
            // Without the number of its version, or each browser would stand there many times
            await all(
              `SELECT ${['browser', 'system'].includes(part) ? `rtrim(rtrim(${part}, '0123456789'))` : part} AS name, count(*) AS times, count(DISTINCT visitor) AS visitors
                FROM visits WHERE time >= ? AND ${part} != '' GROUP BY 1 ORDER BY visitors DESC, times DESC LIMIT 12`,
              since,
            ),
          ]),
        ),
      )
      return {
        days: await all("SELECT date(time, '+330 minutes') AS day, count(*) AS times, count(DISTINCT visitor) AS visitors FROM visits WHERE time >= ? GROUP BY 1 ORDER BY 1", since),
        hours: await all("SELECT CAST(strftime('%H', time, '+330 minutes') AS INTEGER) AS hour, count(*) AS times FROM visits WHERE time >= ? GROUP BY 1", since),
        total: await one('SELECT count(*) AS times, count(DISTINCT visitor) AS visitors FROM visits WHERE time >= ?', since),
        by,
        // Of the random number only enough to tell one from another
        latest: await all(`SELECT time, substr(visitor, 1, 5) AS visitor, page, ${OF_VISIT.join(', ')} FROM visits ORDER BY time DESC, rowid DESC LIMIT ?`, most),
      }
    },
    download: async (file, visitor) => {
      await ask('INSERT INTO downloads VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET times = times + 1', file, await short(visitor)).run()
    },
    downloads: () => all('SELECT file, sum(times) AS times, count(*) AS visitors FROM downloads GROUP BY file'),
    views: async () => ({
      // Someone who read several pages is one visitor of the site
      ...(await one('SELECT coalesce(sum(times), 0) AS views, count(DISTINCT visitor) AS visitors FROM views')),
      pages: await all('SELECT page, sum(times) AS views, count(*) AS visitors FROM views GROUP BY page'),
    }),

    // ---- The words of the pages ----
    /** Only what differs from the words the site comes with, and only what it still has a place for */
    texts,
    /** The texts after the change, or false if someone else changed one meanwhile. seen: what stood there before */
    async saveTexts(admin, page, values, seen) {
      const before = await texts()
      const keys = Object.keys(values)
      if (keys.some((key) => (before[key] ?? FIELDS.get(key).value) !== seen[key])) return false
      await db.batch([
        ...keys.map((key) => {
          const value = values[key].replaceAll('\r\n', '\n').trim()
          return value === FIELDS.get(key).value
            ? ask('DELETE FROM texts WHERE key = ?', key)
            : ask('INSERT INTO texts VALUES (?, ?) ON CONFLICT DO UPDATE SET value = excluded.value', key, value)
        }),
        note(admin, 'texts', page, Object.fromEntries(keys.map((key) => [key, seen[key]]))),
      ])
      return texts()
    },

    log: () => all('SELECT * FROM log ORDER BY rowid'),
    /** The newest changes, with the name of the inscription as it is, or as it was before it was deleted */
    recent: (most) =>
      all(
        `SELECT l.time, l.admin, l.action, CASE WHEN l.action = 'texts' THEN l.place END AS page,
          CASE WHEN l.action != 'texts' THEN coalesce(p.name, json_extract(l.before, '$.name')) END AS name
        FROM log l LEFT JOIN places p ON p.id = l.place ORDER BY l.rowid DESC LIMIT ?`,
        most,
      ),
  }
}
