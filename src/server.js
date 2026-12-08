// Builds the Express app: one process, every release folder under definitions/ mounted at /<release>.
import express from 'express';
import { readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRelease } from './engine/definitions.js';
import { loadFaults, FaultSwitch } from './engine/faults.js';
import { openStore } from './engine/store.js';
import { seedRelease, readSeedChain, seedChainOf } from './engine/seed.js';
import { releaseRouter } from './web/routes.js';
import { h } from './web/html.js';

const PUBLIC_DIR = fileURLToPath(new URL('./web/public/', import.meta.url));

export function releaseDirs(definitionsDir) {
  return readdirSync(definitionsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(path.join(definitionsDir, d.name, 'release.yaml')))
    .map((d) => path.join(definitionsDir, d.name))
    .sort();
}

// The host date of a release's seed chain (system.yaml hostDate, else today); null if unreadable.
function seedHostDate(seedDir, release) {
  try {
    return readSeedChain(seedDir, seedChainOf(release)).system.hostDate;
  } catch {
    return null;
  }
}

// Loads every release and opens data/<release>.db, seeding a DB that has no business date yet.
// A DB from before HOST.DATE existed gets it from the seed; nothing else is re-seeded.
export async function openReleases({ definitionsDir, seedDir, dataDir, faults: selection = 'none' }) {
  const releases = new Map();
  for (const dir of releaseDirs(definitionsDir)) {
    const release = await loadRelease(dir);
    const store = openStore(path.join(path.resolve(dataDir), `${release.name}.db`));
    if (!store.today()) seedRelease(store, release, seedDir);
    else if (!store.getSystem('HOST.DATE')) store.setSystem('HOST.DATE', seedHostDate(seedDir, release) ?? store.today());
    const faults = new FaultSwitch(await loadFaults(dir), selection);
    releases.set(release.name, { release, store, faults });
  }
  return releases;
}

export async function createApp({ definitionsDir, seedDir, dataDir, config }) {
  const app = express();
  app.disable('x-powered-by');
  app.locals.config = config;
  app.locals.seedDir = seedDir;
  app.locals.releases = await openReleases({ definitionsDir, seedDir, dataDir, faults: config.faults });

  app.use('/static', express.static(PUBLIC_DIR, { fallthrough: false }));
  // `/` opens DEFAULT_RELEASE when set, otherwise the newest release (r27 over r25).
  const names = [...app.locals.releases.keys()];
  if (config.defaultRelease && !names.includes(config.defaultRelease)) {
    throw new Error(`DEFAULT_RELEASE ${config.defaultRelease} is not a release (${names.join(', ')})`);
  }
  const home = config.defaultRelease || names.at(-1);
  app.get('/', (req, res) => {
    if (!home) return res.status(404).type('text').send('NO RELEASES');
    res.redirect(`${config.baseUrl}/${home}/servlet/BrowserServlet`);
  });
  app.use('/:release', releaseRouter());

  // A plain T24-style message page: no stack traces, no Express defaults.
  const plain = (res, status) => res.status(status).type('html').send(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Meridian Core</title></head>` +
    `<body style="font-family:Verdana,Tahoma,sans-serif;font-size:13px;background:#E1EAE8">` +
    `<p style="color:#c00">${h(status === 404 ? 'PAGE NOT FOUND' : 'SYSTEM ERROR')}</p></body></html>`);

  // Nothing else matched.
  app.use((req, res) => plain(res, 404));

  // Errors: logged, then the plain message.
  app.use((err, req, res, _next) => {
    const status = err.status ?? err.statusCode ?? 500;
    if (status >= 500) console.error(err);
    if (res.headersSent) return;
    plain(res, status);
  });
  return app;
}
