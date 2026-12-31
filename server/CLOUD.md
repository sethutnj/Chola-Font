# Putting the site on Cloudflare

The same site runs on the Mac (`npm run site`) and on Cloudflare. `api.js` and `store.js` are shared;
`app.js` and `mac.js` are only for the Mac, `worker.js` only for Cloudflare.

First time, in this folder:

1. `npm install --save-dev wrangler`: Cloudflare's own tool
2. `npx wrangler login`: opens the browser to log in
3. `npx wrangler d1 create mathil`: makes the database; its id goes into `wrangler.jsonc`
4. `npm run cloud -- data`: moves the inscriptions, page texts and counts. Admins are not moved
5. `npm run cloud -- admin <name>`: asks for the admin's password there
6. `npx vite build` and `npx wrangler deploy`: the site is online

Later:

- After a change to the site: `npx vite build` and `npx wrangler deploy`
- A copy of the data on the Mac: `npm run cloud -- backup`, saved in `server/data/` (not in git: it holds names)
- `npm run cloud -- update`: once, before the first deploy after 2027-01-01: gives the database a place for the details of an inscription
- To try it all on the Mac first: add `--local` to the `cloud` commands, then `npx wrangler dev`

After step 4 the two databases are apart: what is changed on one does not reach the other.

How an admin logs in: the browser makes a key from the password (PBKDF2, 600 000 rounds) and sends that; the
database keeps only its hash. This is because the free plan allows 10 ms of computing for each request.
