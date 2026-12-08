// Entry point: read config, build the app, listen.
import { fileURLToPath } from 'node:url';
import { loadConfig } from './config.js';
import { createApp } from './server.js';

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const config = loadConfig({ ...process.env, FAULTS: process.env.FAULTS ?? 'all' });
const app = await createApp({
  definitionsDir: root('definitions'),
  seedDir: root('seed'),
  dataDir: config.dataDir,
  config,
});
app.listen(config.port, config.host, (err) => {
  if (err) throw err;
  for (const name of app.locals.releases.keys()) {
    console.log(`Meridian Core ${name}: http://localhost:${config.port}/${name}/servlet/BrowserServlet`);
  }
});
