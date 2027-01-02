import { KNOWN } from '../src/temple/known.js'

// The tables, the same on the Mac and on Cloudflare; only the admins differ, since a password is checked differently there
const SHARED = [
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, admin TEXT NOT NULL REFERENCES admins(name) ON DELETE CASCADE, ends INTEGER NOT NULL) STRICT`,
  `CREATE TABLE IF NOT EXISTS places (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, lat REAL, lon REAL, text TEXT NOT NULL, about TEXT NOT NULL, by TEXT NOT NULL,
    approved INTEGER NOT NULL DEFAULT 0, made TEXT NOT NULL, changed TEXT NOT NULL,
    more TEXT NOT NULL DEFAULT '{}') STRICT`,
  'CREATE TABLE IF NOT EXISTS log (time TEXT NOT NULL, admin TEXT, action TEXT NOT NULL, place TEXT, before TEXT) STRICT',
  'CREATE INDEX IF NOT EXISTS log_place ON log (place, action)',
  `CREATE TABLE IF NOT EXISTS views (
    page TEXT NOT NULL, visitor TEXT NOT NULL, times INTEGER NOT NULL, PRIMARY KEY (page, visitor)) STRICT, WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS downloads (
    file TEXT NOT NULL, visitor TEXT NOT NULL, times INTEGER NOT NULL, PRIMARY KEY (file, visitor)) STRICT, WITHOUT ROWID`,
  'CREATE TABLE IF NOT EXISTS texts (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT',
  // One photograph of an inscription, for the admins to compare. In parts, since a line of a copy of the database may not be long
  `CREATE TABLE IF NOT EXISTS photos (
    place TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE, n INTEGER NOT NULL, part TEXT NOT NULL, train INTEGER NOT NULL,
    PRIMARY KEY (place, n)) STRICT, WITHOUT ROWID`,
  // What an admin decided about a photograph: whose it is, and whether visitors see it. Without a line here they do not
  `CREATE TABLE IF NOT EXISTS pictures (
    place TEXT PRIMARY KEY REFERENCES places(id) ON DELETE CASCADE, credit TEXT NOT NULL, shown INTEGER NOT NULL, changed TEXT NOT NULL) STRICT`,
  // The admins' devices that want to be told of a new inscription, and the key the site signs with
  `CREATE TABLE IF NOT EXISTS devices (
    endpoint TEXT PRIMARY KEY, admin TEXT NOT NULL REFERENCES admins(name) ON DELETE CASCADE, made TEXT NOT NULL) STRICT`,
  'CREATE TABLE IF NOT EXISTS alert (id INTEGER PRIMARY KEY CHECK (id = 1), key TEXT NOT NULL) STRICT',
  // How often someone tried lately. The key is a hash, and the row goes when its time is over
  'CREATE TABLE IF NOT EXISTS tries (key TEXT PRIMARY KEY, n INTEGER NOT NULL, ends INTEGER NOT NULL) STRICT',
]

// Once, for a database made before there were details: a place for them, and those of the inscriptions that come with the site
export const ADD_MORE = [
  "ALTER TABLE places ADD COLUMN more TEXT NOT NULL DEFAULT '{}'",
  ...KNOWN.filter(({ more }) => more).map(({ id, more }) => `UPDATE places SET more = '${JSON.stringify(more).replaceAll("'", "''")}' WHERE id = '${id}'`),
].map((line) => `${line};\n`).join('')

export const MAC = ['CREATE TABLE IF NOT EXISTS admins (name TEXT PRIMARY KEY, salt BLOB NOT NULL, hash BLOB NOT NULL, made TEXT NOT NULL) STRICT', ...SHARED]
export const CLOUD = [
  'CREATE TABLE IF NOT EXISTS admins (name TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL, made TEXT NOT NULL) STRICT',
  // One secret number, from which names that are not there get a salt that looks real
  'CREATE TABLE IF NOT EXISTS secret (id INTEGER PRIMARY KEY CHECK (id = 1), value TEXT NOT NULL) STRICT',
  ...SHARED,
]
