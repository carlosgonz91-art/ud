# Unemployed & Dangerous

Phone app (installable web app) for tracking a Texas unemployment claim and job hunt.
Runs entirely in the browser: data stays on the phone, Gmail is read with your own Google sign-in, backups go to your Google Drive. No server.

- `index.html` page, `app.js` UI + Google calls, `core.js` pure logic (email sorting, earnings limit)
- `tests/core.test.js`: `node tests/core.test.js`
- Release: bump `VERSION` in app.js and `CACHE` in sw.js
