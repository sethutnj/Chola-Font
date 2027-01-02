import { KNOWN } from '../src/temple/known.js'

/**
 * Gives a number to every inscription that has none yet, the oldest first. They run anew each month, as it is in India when
 * the inscription comes: month 2701 and n 1 make mathil270101
 */
export const NUMBER_ALL = `INSERT INTO numbers (month, n, place)
  SELECT month, coalesce((SELECT max(n) FROM numbers b WHERE b.month = a.month), 0) + row_number() OVER (PARTITION BY month ORDER BY made, line), id
  FROM (SELECT id, made, rowid AS line, CAST(substr(strftime('%Y%m', made, '+330 minutes'), 3) AS INTEGER) AS month
    FROM places WHERE id NOT IN (SELECT place FROM numbers)) a`
/** The digits of an inscription's id, where its line of `numbers` is n */
export const NO = "printf('%04d%02d', n.month, n.n) AS no"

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
  // Each view by itself (visit.js), for a year
  `CREATE TABLE IF NOT EXISTS visits (
    time TEXT NOT NULL, visitor TEXT NOT NULL, page TEXT NOT NULL, browser TEXT NOT NULL, system TEXT NOT NULL, device TEXT NOT NULL,
    screen TEXT NOT NULL, language TEXT NOT NULL, source TEXT NOT NULL, country TEXT NOT NULL, region TEXT NOT NULL, city TEXT NOT NULL) STRICT`,
  'CREATE INDEX IF NOT EXISTS visits_time ON visits (time)',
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
  // The number of each inscription, which its link carries. A line stays when the inscription goes, so no number ever comes twice
  `CREATE TABLE IF NOT EXISTS numbers (
    month INTEGER NOT NULL, n INTEGER NOT NULL, place TEXT NOT NULL UNIQUE, PRIMARY KEY (month, n)) STRICT, WITHOUT ROWID`,
  NUMBER_ALL,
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
