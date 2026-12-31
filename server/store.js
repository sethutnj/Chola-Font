// The database: the inscriptions, the admins, who is logged in, and a record of every change
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { chmodSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { promisify } from 'node:util'
import { KNOWN } from '../src/temple/known.js'

const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const HOURS = 8
const derive = promisify(scrypt)
const short = (token) => createHash('sha256').update(token).digest('hex')
const now = () => new Date().toISOString()

/** What is wrong with an inscription that was sent, or null. Only these fields are ever kept. */
export function problem(p, { needsPlace = true, needsName = true } = {}) {
  const words = (value, most, needed) => typeof value === 'string' && value.length <= most && (!needed || value.trim() !== '')
  if (!p || typeof p !== 'object' || Array.isArray(p)) return 'shape'
  if (!words(p.name, 120, true)) return 'name'
  if (!words(p.text, 20000, true)) return 'text'
  if (!words(p.about, 5000, false)) return 'about'
  if (!words(p.by, 80, needsName)) return 'by'
  if (p.at === null && !needsPlace) return null
  const [lat, lon] = Array.isArray(p.at) && p.at.length === 2 ? p.at : []
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return 'at'
  return null
}

export function openStore(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(file)
  if (file !== ':memory:') chmodSync(file, 0o600)
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS admins (name TEXT PRIMARY KEY, salt BLOB NOT NULL, hash BLOB NOT NULL, made TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, admin TEXT NOT NULL REFERENCES admins(name) ON DELETE CASCADE, ends INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS places (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, lat REAL, lon REAL, text TEXT NOT NULL, about TEXT NOT NULL, by TEXT NOT NULL,
      approved INTEGER NOT NULL DEFAULT 0, made TEXT NOT NULL, changed TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS log (time TEXT NOT NULL, admin TEXT, action TEXT NOT NULL, place TEXT, before TEXT) STRICT;
    CREATE TABLE IF NOT EXISTS views (
      page TEXT NOT NULL, visitor TEXT NOT NULL, times INTEGER NOT NULL, PRIMARY KEY (page, visitor)) STRICT, WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS downloads (
      file TEXT NOT NULL, visitor TEXT NOT NULL, times INTEGER NOT NULL, PRIMARY KEY (file, visitor)) STRICT, WITHOUT ROWID;
  `)

  const out = ({ lat, lon, approved, ...p }) => ({ ...p, at: lat === null ? null : [lat, lon], approved: approved === 1 })
  const get = db.prepare('SELECT * FROM places WHERE id = ?')
  const add = db.prepare(
    'INSERT INTO places (id, name, lat, lon, text, about, by, approved, made, changed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  )
  const note = (admin, action, id, before = null) =>
    db.prepare('INSERT INTO log VALUES (?, ?, ?, ?, ?)').run(now(), admin, action, id, before && JSON.stringify(before))
  const insert = (id, p, approved) => {
    const time = now()
    const tidy = (value) => value.trim()
    add.run(id, tidy(p.name), p.at?.[0] ?? null, p.at?.[1] ?? null, tidy(p.text), tidy(p.about), tidy(p.by), approved, time, time)
  }
  // A new database begins with the inscriptions that come with the site
  if (!db.prepare('SELECT 1 FROM log LIMIT 1').get()) {
    for (const p of KNOWN) insert(p.id, { by: '', ...p }, 1)
    note(null, 'begun', null)
  }

  // Hashed for names that are not there too, so the time taken does not tell which names are
  const nobody = { salt: randomBytes(16), hash: randomBytes(32) }

  return {
    close: () => db.close(),

    // ---- Admins ----
    async setAdmin(name, password) {
      const salt = randomBytes(16)
      const hash = await derive(password, salt, 32, COST)
      db.prepare(
        'INSERT INTO admins VALUES (?, ?, ?, ?) ON CONFLICT (name) DO UPDATE SET salt = excluded.salt, hash = excluded.hash',
      ).run(name, salt, hash, now())
      // A changed password ends every login made with the old one
      db.prepare('DELETE FROM sessions WHERE admin = ?').run(name)
    },
    admins: () => db.prepare('SELECT name, made FROM admins ORDER BY name').all(),
    dropAdmin: (name) => db.prepare('DELETE FROM admins WHERE name = ?').run(name).changes > 0,

    /** A new session token, or null */
    async login(name, password) {
      const admin = db.prepare('SELECT salt, hash FROM admins WHERE name = ?').get(name)
      const { salt, hash } = admin ?? nobody
      const given = await derive(password, salt, 32, COST)
      if (!timingSafeEqual(given, hash) || !admin) return null
      const token = randomBytes(32).toString('base64url')
      db.prepare('DELETE FROM sessions WHERE ends < ?').run(Date.now())
      // Only its hash is kept: a copy of the database lets nobody in
      db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(short(token), name, Date.now() + HOURS * 3600e3)
      note(name, 'login', null)
      return token
    },
    who: (token) =>
      (token && db.prepare('SELECT admin FROM sessions WHERE token = ? AND ends > ?').get(short(token), Date.now())?.admin) || null,
    logout: (token) => db.prepare('DELETE FROM sessions WHERE token = ?').run(short(token)),
    seconds: HOURS * 3600,

    // ---- Inscriptions ----
    published: () =>
      db.prepare('SELECT id, name, lat, lon, text, about, by, approved FROM places WHERE approved = 1 ORDER BY made, rowid').all().map(out),
    all: () => db.prepare('SELECT * FROM places ORDER BY made DESC, rowid DESC').all().map(out),
    waiting: () => db.prepare('SELECT count(*) AS n FROM places WHERE approved = 0').get().n,
    send(p) {
      const id = randomUUID()
      insert(id, p, 0)
      note(null, 'sent', id)
    },
    /** The place after the change; null if it is gone, false if someone else changed it meanwhile */
    change(admin, id, seen, { place, approved }) {
      const before = get.get(id)
      if (!before) return null
      if (before.changed !== seen) return false
      const p = place ?? out(before)
      // Never the same time twice, or two changes at once could not be told apart
      const time = now() > before.changed ? now() : new Date(Date.parse(before.changed) + 1).toISOString()
      db.prepare('UPDATE places SET name = ?, lat = ?, lon = ?, text = ?, about = ?, by = ?, approved = ?, changed = ? WHERE id = ?').run(
        p.name.trim(), p.at?.[0] ?? null, p.at?.[1] ?? null, p.text.trim(), p.about.trim(), p.by.trim(),
        approved === undefined ? before.approved : Number(approved), time, id,
      )
      note(admin, place ? 'edited' : approved ? 'approved' : 'hidden', id, before)
      return out(get.get(id))
    },
    drop(admin, id) {
      const before = get.get(id)
      if (!before) return false
      db.prepare('DELETE FROM places WHERE id = ?').run(id)
      // The words stay in the record, should it have been a mistake
      note(admin, 'deleted', id, before)
      return true
    },

    // ---- Views ----
    /** visitor: the random number a browser was given. Nothing else about anyone is kept. */
    view: (page, visitor) =>
      db.prepare('INSERT INTO views VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET times = times + 1').run(page, short(visitor)),
    download: (file, visitor) =>
      db.prepare('INSERT INTO downloads VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET times = times + 1').run(file, short(visitor)),
    downloads: () => db.prepare('SELECT file, sum(times) AS times, count(*) AS visitors FROM downloads GROUP BY file').all(),
    views: () => ({
      // Someone who read several pages is one visitor of the site
      ...db.prepare('SELECT coalesce(sum(times), 0) AS views, count(DISTINCT visitor) AS visitors FROM views').get(),
      pages: db.prepare('SELECT page, sum(times) AS views, count(*) AS visitors FROM views GROUP BY page').all(),
    }),

    log: () => db.prepare('SELECT * FROM log').all(),
  }
}
