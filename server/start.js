// npm run site -- --port 5181 --wifi
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { makeApp } from './app.js'
import { openStore } from './mac.js'

const here = (path) => fileURLToPath(new URL(path, import.meta.url))
const { values } = parseArgs({
  options: {
    port: { type: 'string', default: '5182' },
    // Seen by the other devices on the network, not by this computer alone
    wifi: { type: 'boolean', default: false },
    // Only where a proxy of ours adds https before this server
    'behind-proxy': { type: 'boolean', default: false },
  },
})
const store = openStore(process.env.MADHIL_DB ?? here('./data/madhil.db'))
if (!(await store.admins()).length) console.log('No admin yet. Make one with: npm run admin -- add <name>')
makeApp({ store, dist: here('../dist'), behindProxy: values['behind-proxy'] }).listen(
  Number(values.port),
  values.wifi ? '0.0.0.0' : '127.0.0.1',
  () => console.log(`மதில் at http://localhost:${values.port}`),
)
