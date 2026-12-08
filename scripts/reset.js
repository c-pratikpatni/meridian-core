// Re-seeds every release DB under DATA_DIR from seed/<release>/*.yaml.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { loadConfig } from '../src/config.js';
import { releaseDirs } from '../src/server.js';
import { loadRelease } from '../src/engine/definitions.js';
import { openStore } from '../src/engine/store.js';
import { seedRelease } from '../src/engine/seed.js';

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const config = loadConfig(process.env);
for (const dir of releaseDirs(root('definitions'))) {
  const release = await loadRelease(dir);
  const file = path.join(path.resolve(config.dataDir), `${release.name}.db`);
  seedRelease(openStore(file), release, root('seed'));
  console.log(`reset ${release.name} → ${file}`);
}
