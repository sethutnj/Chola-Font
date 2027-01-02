// The database on the Mac: a file, spoken to like Cloudflare's D1
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { chmodSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { promisify } from 'node:util'
import { KNOWN } from '../src/temple/known.js'
import { ADD_MORE, MAC, NUMBER_ALL } from './schema.js'
import { makeStore } from './store.js'

const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const derive = promisify(scrypt)

/** A file, or ':memory:', that answers like D1 */
export function likeD1(file, tables) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(file)
  if (file !== ':memory:') chmodSync(file, 0o600)
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
  for (const table of tables) db.exec(table)
  const prepare = (sql, values = []) => {
    const run = () => ({ results: db.prepare(sql).all(...values).map((row) => ({ ...row })) })
    return { bind: (...given) => prepare(sql, given), now: run, all: async () => run(), run: async () => run() }
  }
  return {
    raw: db,
    prepare: (sql) => prepare(sql),
    // All of them or none
    async batch(asked) {
      db.exec('BEGIN')
      try {
        const done = asked.map((statement) => statement.now())
        db.exec('COMMIT')
        return done
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
  }
}

export function openStore(file) {
  const db = likeD1(file, MAC)
  const { raw } = db
  if (!raw.prepare('PRAGMA table_info(places)').all().some(({ name }) => name === 'more')) raw.exec(ADD_MORE)
  // Hashed for names that are not there too, so the time taken does not tell which names are
  const nobody = { salt: randomBytes(16), hash: randomBytes(32) }
  const store = makeStore(db, {
    async check(name, password) {
      const admin = raw.prepare('SELECT salt, hash FROM admins WHERE name = ?').get(name)
      const { salt, hash } = admin ?? nobody
      return timingSafeEqual(await derive(password, salt, 32, COST), hash) && Boolean(admin)
    },
  })
  // A new database begins with the inscriptions that come with the site
  if (!raw.prepare('SELECT 1 FROM log LIMIT 1').get()) {
    const time = new Date().toISOString()
    const add = raw.prepare('INSERT INTO places (id, name, lat, lon, text, about, by, approved, made, changed, more) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)')
    for (const { id, name, at, text, about, by = '', more = {} } of KNOWN) add.run(id, name, at?.[0] ?? null, at?.[1] ?? null, text.trim(), about.trim(), by, time, time, JSON.stringify(more))
    raw.exec(NUMBER_ALL)
    raw.prepare("INSERT INTO log VALUES (?, NULL, 'begun', NULL, NULL)").run(time)
  }
  return {
    ...store,
    raw,
    close: () => raw.close(),
    async setAdmin(name, password) {
      const salt = randomBytes(16)
      const hash = await derive(password, salt, 32, COST)
      raw
        .prepare('INSERT INTO admins VALUES (?, ?, ?, ?) ON CONFLICT (name) DO UPDATE SET salt = excluded.salt, hash = excluded.hash')
        .run(name, salt, hash, new Date().toISOString())
      // A changed password ends every login made with the old one
      raw.prepare('DELETE FROM sessions WHERE admin = ?').run(name)
    },
    dropAdmin: (name) => raw.prepare('DELETE FROM admins WHERE name = ?').run(name).changes > 0,
  }
}
