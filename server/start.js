// npm run site -- --port 5181 --wifi
// It shows the data of the site online. With --own it has its own instead, in server/data, apart from the one online
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { makeApp } from './app.js'
import { openStore } from './mac.js'
import { makeOnline } from './online.js'

const here = (path) => fileURLToPath(new URL(path, import.meta.url))
const { values } = parseArgs({
  options: {
    port: { type: 'string', default: '5182' },
    // Seen by the other devices on the network, not by this computer alone
    wifi: { type: 'boolean', default: false },
    own: { type: 'boolean', default: Boolean(process.env.MADHIL_DB) },
    // Only where a proxy of ours adds https before this server
    'behind-proxy': { type: 'boolean', default: false },
  },
})
const online = values.own ? undefined : makeOnline()
const store = online ? undefined : openStore(process.env.MADHIL_DB ?? here('./data/madhil.db'))
if (store && !(await store.admins()).length) console.log('No admin yet. Make one with: npm run admin -- add <name>')
makeApp({ store, online, dist: here('../dist'), behindProxy: values['behind-proxy'] }).listen(
  Number(values.port),
  values.wifi ? '0.0.0.0' : '127.0.0.1',
  () => console.log(`மதில் at http://localhost:${values.port}${online ? `, with the data of ${online.site}` : ''}`),
)
