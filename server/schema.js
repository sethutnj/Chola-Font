// The tables, the same on the Mac and on Cloudflare; only the admins differ, since a password is checked differently there
const SHARED = [
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, admin TEXT NOT NULL REFERENCES admins(name) ON DELETE CASCADE, ends INTEGER NOT NULL) STRICT`,
  `CREATE TABLE IF NOT EXISTS places (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, lat REAL, lon REAL, text TEXT NOT NULL, about TEXT NOT NULL, by TEXT NOT NULL,
    approved INTEGER NOT NULL DEFAULT 0, made TEXT NOT NULL, changed TEXT NOT NULL) STRICT`,
  'CREATE TABLE IF NOT EXISTS log (time TEXT NOT NULL, admin TEXT, action TEXT NOT NULL, place TEXT, before TEXT) STRICT',
  'CREATE INDEX IF NOT EXISTS log_place ON log (place, action)',
  `CREATE TABLE IF NOT EXISTS views (
    page TEXT NOT NULL, visitor TEXT NOT NULL, times INTEGER NOT NULL, PRIMARY KEY (page, visitor)) STRICT, WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS downloads (
    file TEXT NOT NULL, visitor TEXT NOT NULL, times INTEGER NOT NULL, PRIMARY KEY (file, visitor)) STRICT, WITHOUT ROWID`,
  'CREATE TABLE IF NOT EXISTS texts (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT',
  // How often someone tried lately. The key is a hash, and the row goes when its time is over
  'CREATE TABLE IF NOT EXISTS tries (key TEXT PRIMARY KEY, n INTEGER NOT NULL, ends INTEGER NOT NULL) STRICT',
]

export const MAC = ['CREATE TABLE IF NOT EXISTS admins (name TEXT PRIMARY KEY, salt BLOB NOT NULL, hash BLOB NOT NULL, made TEXT NOT NULL) STRICT', ...SHARED]
export const CLOUD = [
  'CREATE TABLE IF NOT EXISTS admins (name TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL, made TEXT NOT NULL) STRICT',
  // One secret number, from which names that are not there get a salt that looks real
  'CREATE TABLE IF NOT EXISTS secret (id INTEGER PRIMARY KEY CHECK (id = 1), value TEXT NOT NULL) STRICT',
  ...SHARED,
]
