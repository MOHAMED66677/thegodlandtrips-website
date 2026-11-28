# Marrakech Odyssey backend

A small Cloudflare Worker with a D1 database. It does three things:

1. **Booking requests**: saves every request sent from the site (activity pages and the home quote form), including those that also went to WhatsApp.
2. **Reviews**: travellers send a review, the team approves it, and it appears on the site.
3. **Admin page**: `https://api.marrakechodyssey.com/admin`, protected by a password, for the team only.

It's free on Cloudflare's free plan at this traffic level. The website itself stays on GitHub Pages.

Until `apiUrl` is set in `content/site.js`, the site works exactly as before (WhatsApp and e-mail only).

## Turning it on (once, about 15 minutes)

Open a terminal **in this `backend` folder**:

```
npm install
npx wrangler login
```
`wrangler login` opens Cloudflare in your browser. Sign in yourself and click **Allow**.

```
npx wrangler d1 create marrakech-odyssey
```
Copy the `database_id` it prints into `wrangler.toml`, replacing `REPLACE-WITH-THE-ID-...`.

```
npm run db:remote
npx wrangler secret put ADMIN_PASSWORD
```
Type a long password: it is the admin page password. It is stored by Cloudflare and never written in a file.

```
npm run deploy
```
Cloudflare creates `api.marrakechodyssey.com` automatically. Open `https://api.marrakechodyssey.com/admin`; the browser asks for a user name (type anything, e.g. `admin`) and the password.

Last step: in `content/site.js`, set `apiUrl: "https://api.marrakechodyssey.com"`, then build and publish the site. That turns on:
- the "Pas de WhatsApp ? Envoyer la demande ici" form on activity pages;
- reviews sent to the database instead of WhatsApp, with approved ones shown on the site;
- the updated privacy text (requests stored, deleted after 2 years).

## E-mail alerts (optional)

To receive an e-mail for each new request or review:

1. In the Cloudflare dashboard, go to **marrakechodyssey.com → Email → Email Routing** and enable it. Add `marrakech.odyssey.travel@gmail.com` as a destination and click the link in the confirmation e-mail.
2. In `wrangler.toml`, remove the `#` on the three `[[send_email]]` lines.
3. Run `npm run deploy` again.

## Day to day

- **New requests**: shown under *Demandes*. Change the state (Nouvelle → Confirmée → Terminée), add a private note, or reply with the WhatsApp / E-mail buttons.
- **Reviews**: under *Avis → À valider*. Click **Publier** to show a review, **Refuser** to hide it. Only correct a typo with the author's OK, and never write or edit reviews to make them sound better.
- **Deleting someone's data**: when a customer asks, click **Supprimer** on their request or review.
- Requests older than 2 years are deleted automatically each month (`RETENTION_DAYS`).

## Protection built in

- Only marrakechodyssey.com can send to the API (other sites are refused).
- There are at most 6 submissions per visitor per 10 minutes, plus a hidden "robot trap" field.
- Visitor IP addresses are never stored, only a salted fingerprint used for the limit.
- The admin page asks for a password and is never indexed by Google. It cannot be shown inside another site.

## Testing on this computer

`npm run dev` starts the Worker at http://127.0.0.1:8787 with a local test database (`npm run db:local` creates the tables). It uses `.dev.vars` (not committed) for the local password.

On Windows, the local test server can't start from a folder whose path has accents or apostrophes, such as this OneDrive folder. Copy the `backend` folder to e.g. `C:\mo-backend` to test locally. Deploying works from here.
