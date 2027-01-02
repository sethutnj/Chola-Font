// Moving to Cloudflare, and keeping it: npm run cloud -- data | admin <name> | backup | daily on|off | update
// Each step runs wrangler, Cloudflare's own tool, with the login of whoever sits at the Mac. `--local` tries it on the Mac only.
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { keyOf } from '../src/key.js'
import { oldOnes, schedule } from './daily.js'
import { openStore } from './mac.js'
import { newPassword } from './password.js'
import { CLOUD } from './schema.js'
import { short } from './store.js'

const NAME = 'mathil'
const here = (path) => fileURLToPath(new URL(path, import.meta.url))
const quoted = (value) => (value === null ? 'NULL' : typeof value === 'number' ? String(value) : `'${value.replaceAll("'", "''")}'`)

/** Everything a new database on Cloudflare begins with. The admins are not in it: they choose a new password there */
export function dataSql(raw) {
  const rows = ['places', 'numbers', 'log', 'views', 'visits', 'downloads', 'texts', 'photos', 'pictures'].flatMap((table) =>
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
  } else if (what === 'daily' && !name) {
    // Run by the Mac each day; only what it saved itself is ever cleared away
    const folder = here('./data/daily/')
    mkdirSync(folder, { recursive: true, mode: 0o700 })
    const file = `${folder}cloud-${new Date().toISOString().slice(0, 10)}.sql`
    const coming = `${file}.part`
    if (!wrangler('d1', 'export', NAME, where, '--output', coming) || !existsSync(coming) || statSync(coming).size < 1000) {
      rmSync(coming, { force: true })
      stop(`${new Date().toISOString()} Not saved`)
    }
    chmodSync(coming, 0o600)
    renameSync(coming, file)
    for (const old of oldOnes(readdirSync(folder))) rmSync(folder + old)
    console.log(`${new Date().toISOString()} Saved in ${file}`)
  } else if (what === 'daily' && (name === 'on' || name === 'off')) {
    const list = `${homedir()}/Library/LaunchAgents/madhil.backup.plist`
    const mac = `gui/${process.getuid()}`
    spawnSync('launchctl', ['bootout', mac, list], { stdio: 'ignore' })
    if (name === 'off') {
      rmSync(list, { force: true })
      console.log('No more daily copies. Those already made stay in server/data/daily')
    } else {
      mkdirSync(here('./data/daily/'), { recursive: true, mode: 0o700 })
      mkdirSync(dirname(list), { recursive: true })
      writeFileSync(list, schedule({ node: process.execPath, script: here('./cloud.js'), log: here('./data/daily/log.txt') }))
      if (spawnSync('launchctl', ['bootstrap', mac, list], { stdio: 'inherit' }).status !== 0) stop('The Mac did not take it')
      console.log('Each day at 11 in the morning, or when the Mac next wakes, a copy comes to server/data/daily. The newest 30 are kept')
    }
  } else if (what === 'update') {
    // Only what is not there yet is made; nothing that is there is touched
    if (!run(CLOUD.map((line) => `${line};\n`).join(''))) stop('Not changed')
    console.log('The database has every table the site needs')
  } else {
    stop('npm run cloud -- data | admin <name> | backup | daily on|off | update')
  }
}
