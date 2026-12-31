// Moving to Cloudflare, and keeping it: npm run cloud -- data | admin <name> | backup | update
// Each step runs wrangler, Cloudflare's own tool, with the login of whoever sits at the Mac. `--local` tries it on the Mac only.
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { chmodSync, existsSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { keyOf } from '../src/key.js'
import { openStore } from './mac.js'
import { newPassword } from './password.js'
import { ADD_MORE, CLOUD } from './schema.js'
import { short } from './store.js'

const NAME = 'mathil'
const here = (path) => fileURLToPath(new URL(path, import.meta.url))
const quoted = (value) => (value === null ? 'NULL' : typeof value === 'number' ? String(value) : `'${value.replaceAll("'", "''")}'`)

/** Everything a new database on Cloudflare begins with. The admins are not in it: they choose a new password there */
export function dataSql(raw) {
  const rows = ['places', 'log', 'views', 'downloads', 'texts'].flatMap((table) =>
    raw
      .prepare(`SELECT * FROM ${table}${['places', 'log'].includes(table) ? ' ORDER BY rowid' : ''}`)
      .all()
      .map((row) => `INSERT INTO ${table} (${Object.keys(row).join(', ')}) VALUES (${Object.values(row).map(quoted).join(', ')})`),
  )
  return [...CLOUD, `INSERT INTO secret VALUES (1, '${randomBytes(24).toString('hex')}')`, ...rows].map((line) => `${line};\n`).join('')
}

/** An admin with this password; only a hash of a key made from it is written */
export async function adminSql(name, password) {
  const salt = randomBytes(16).toString('base64url')
  const row = [name, salt, await short(await keyOf(password, salt)), new Date().toISOString()].map(quoted).join(', ')
  return (
    `INSERT INTO admins VALUES (${row}) ON CONFLICT (name) DO UPDATE SET salt = excluded.salt, hash = excluded.hash;\n` +
    `DELETE FROM sessions WHERE admin = ${quoted(name)};\n`
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const words = process.argv.slice(2)
  const where = words.includes('--local') ? '--local' : '--remote'
  const [what, name] = words.filter((word) => word !== '--local')
  const stop = (message) => {
    console.error(message)
    process.exit(1)
  }
  const wrangler = (...args) => {
    if (!existsSync(here('../node_modules/.bin/wrangler'))) stop('Cloudflare’s tool is not here yet. Install it with: npm install --save-dev wrangler')
    return spawnSync(here('../node_modules/.bin/wrangler'), args, { stdio: 'inherit', cwd: here('..') }).status === 0
  }
  // The words go through a file only the owner can read, gone again right after
  const run = (sql) => {
    const file = here(`./data/to-cloud-${process.pid}.sql`)
    writeFileSync(file, sql, { mode: 0o600 })
    try {
      return wrangler('d1', 'execute', NAME, where, '--file', file, '--yes')
    } finally {
      rmSync(file, { force: true })
    }
  }
  if (what === 'data') {
    const store = openStore(process.env.MADHIL_DB ?? here('./data/madhil.db'))
    const sql = dataSql(store.raw)
    store.close()
    // A second time it stops at the secret, which can be there only once: nothing on Cloudflare is ever written over
    if (!run(sql)) stop('Not moved')
    console.log('The inscriptions, the page texts and the counts are on Cloudflare')
  } else if (what === 'admin' && name) {
    if (name.length > 80 || /\s/.test(name)) stop('The name must be one word')
    const password = await newPassword(name).catch((wrong) => stop(wrong.message))
    if (!run(await adminSql(name, password))) stop('Not saved')
    console.log(`Saved. ${name} can log in at #/admin`)
  } else if (what === 'backup') {
    const file = here(`./data/cloud-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.sql`)
    if (!wrangler('d1', 'export', NAME, where, '--output', file)) stop('Not saved')
    chmodSync(file, 0o600)
    console.log(`Saved in ${file}`)
  } else if (what === 'update') {
    // It stops by itself where this was done already
    if (!run(ADD_MORE)) stop('Not changed. “duplicate column” above means it was done before')
    console.log('The database now has a place for the details of an inscription')
  } else {
    stop('npm run cloud -- data | admin <name> | backup | update')
  }
}
