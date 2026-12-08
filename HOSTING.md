# Hosting Meridian Core

Meridian Core is a mock T24 core-banking web app for demos (fictional "Gulf Meridian Bank"). It is one
Node.js process on one port: it serves release R27 at `/r27/...` (and R25, the release R27 is built on,
at `/r25/...`). Opening `/` goes to R27.

For a free hosted copy on Render, follow [`DEPLOY-RENDER.md`](DEPLOY-RENDER.md) (uses `render.yaml`).

## What it needs

- **Node.js 26 or newer** (it uses the built-in `node:sqlite`). Check with `node -v`.
- **One always-on instance.** Data lives in SQLite files; sign-in sessions and record locks are held in
  memory. Run a single instance, not several behind a load balancer. Serverless hosts (Vercel, Netlify
  functions, AWS Lambda) do not fit; a small VM or a container host with a disk does (an internal VM,
  Render, Railway, Fly.io, Azure App Service, …).
- **A writable folder for data** (`DATA_DIR`). If it is not on a persistent disk, every restart starts
  from fresh seed data, which is fine for a demo.
- No database server, no build step, no outbound internet at run time.

## Install and start

```bash
npm ci --omit=dev
npm start
```

`npm start` listens on `0.0.0.0:9089` by default. Then open `http://<host>:9089/`.
On the first start it creates and seeds `data/r25.db` and `data/r27.db`.

To re-seed (wipe all entered deals and customers): stop the server, run `npm run reset` with the same
`DATA_DIR`, start again. Or delete the `DATA_DIR` folder before starting.

## Settings (environment variables)

| Variable | Default | Use |
|---|---|---|
| `PORT` | `9089` | Port to listen on. Most hosts set this for you. |
| `HOST` | `0.0.0.0` | Listen address. |
| `DATA_DIR` | `./data` | Folder for the SQLite files. Point it at the persistent disk. |
| `FAULTS` | `all` with `npm start` | The demo's planted defects: `all` (on, for the AI-testing demo), `none` (clean behaviour), or a list such as `F1,F3`. Same as `npm run start:walkthrough` when `none`. |
| `ADMIN_TOKEN` | unset | Unset: the admin endpoints (change business date, reset, switch faults) are off. Set it to a long random value only if the presenter needs them; it is sent as the `X-Admin-Token` header. |
| `DEFAULT_RELEASE` | `r27` | Which release `/` opens. |
| `BASE_URL` | empty | Only if the app sits under a path prefix behind a proxy, e.g. `/meridian`. |

Example:

```bash
PORT=8080 DATA_DIR=/var/lib/meridian FAULTS=all npm start
```

## Signing in

The demo users (inputter, authoriser, dealer, …) and their test passwords are in `seed/r25/users.yaml`
(R27 uses the same users). They are demo-only values; share them with the demo team directly, not on
the hosted page.

## Behind HTTPS / a reverse proxy

Put it behind the host's HTTPS proxy as usual. Keep the proxy timeout and body size at their defaults;
pages are small, server-rendered HTML in frames. No WebSockets.

## Checking it is up

`GET /` answers `302` to `/r27/servlet/BrowserServlet`; that page is the sign-in screen
("Meridian Core Sign in", "Release R27").
