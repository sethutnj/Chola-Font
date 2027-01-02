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
- `npm run cloud -- daily on` (or `off`): the Mac saves a copy each day in `server/data/daily` and keeps the newest 30; what happened stands in `log.txt` there
- `npm run cloud -- update`: after the tables in `schema.js` grew, before the next deploy. It only makes what is not there yet
- To try it all on the Mac first: add `--local` to the `cloud` commands, then `npx wrangler dev`

`npm run site` on the Mac shows the data of the site online (`online.js`): visitors’ entries go there, views are not counted, and
admins log in only there. With `--own` it uses the old database in `server/data` instead; that one is apart, and changes do not cross.

How an admin logs in: the browser makes a key from the password (PBKDF2, 600 000 rounds) and sends that; the
database keeps only its hash. This is because the free plan allows 10 ms of computing for each request.
