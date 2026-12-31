// The admins of the site: npm run admin -- add <name> | list | remove <name>
// `add` with a name that is there gives it a new password. These are the admins on the Mac; for Cloudflare see cloud.js
import { fileURLToPath } from 'node:url'
import { openStore } from './mac.js'
import { newPassword } from './password.js'

const [what, name] = process.argv.slice(2)
const store = openStore(process.env.MADHIL_DB ?? fileURLToPath(new URL('./data/madhil.db', import.meta.url)))

const stop = (message) => {
  console.error(message)
  process.exit(1)
}

if (what === 'list') {
  for (const admin of await store.admins()) console.log(admin.name, admin.made.slice(0, 10))
} else if (what === 'remove' && name) {
  console.log(store.dropAdmin(name) ? `${name} removed` : `No admin named ${name}`)
} else if (what === 'add' && name) {
  if (name.length > 80 || /\s/.test(name)) stop('The name must be one word')
  const password = await newPassword(name).catch((wrong) => stop(wrong.message))
  await store.setAdmin(name, password)
  console.log(`Saved. ${name} can log in at #/admin`)
} else {
  stop('npm run admin -- add <name> | list | remove <name>')
}
store.close()
