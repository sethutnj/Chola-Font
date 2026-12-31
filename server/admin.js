// The admins of the site: npm run admin -- add <name> | list | remove <name>
// `add` with a name that is there gives it a new password. The password is asked for, never
// taken from the command, where it would stay in the terminal's history.
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { openStore } from './store.js'

const LEAST = 12
const [what, name] = process.argv.slice(2)
const store = openStore(process.env.MADHIL_DB ?? fileURLToPath(new URL('./data/madhil.db', import.meta.url)))

const stop = (message) => {
  console.error(message)
  process.exit(1)
}

if (what === 'list') {
  for (const admin of store.admins()) console.log(admin.name, admin.made.slice(0, 10))
} else if (what === 'remove' && name) {
  console.log(store.dropAdmin(name) ? `${name} removed` : `No admin named ${name}`)
} else if (what === 'add' && name) {
  if (name.length > 80 || /\s/.test(name)) stop('The name must be one word')
  // What is typed is not shown
  const silent = new Writable({ write: (_, __, done) => done() })
  const input = createInterface({ input: process.stdin, output: silent, terminal: Boolean(process.stdin.isTTY) })
  const lines = input[Symbol.asyncIterator]()
  const ask = async (question) => {
    process.stdout.write(question)
    const { value } = await lines.next()
    process.stdout.write('\n')
    return value ?? ''
  }
  const password = await ask(`New password for ${name} (at least ${LEAST} letters, not shown): `)
  if (password.length < LEAST || password.length > 200) stop(`Not saved: the password must have at least ${LEAST} letters`)
  if ((await ask('The same password again: ')) !== password) stop('Not saved: the two were not the same')
  input.close()
  await store.setAdmin(name, password)
  console.log(`Saved. ${name} can log in at #/admin`)
} else {
  stop('npm run admin -- add <name> | list | remove <name>')
}
store.close()
