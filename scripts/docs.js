// npm run docs [-- --release r25] [--check]: generate the documentation, or check it is current.
// Without --release every release under definitions/ is built, each base before the releases on it.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { releasePaths, allReleases } from '../src/docs/paths.js';
import { buildDocs, writeDocs, diffDocs } from '../src/docs/generate.js';
import { htmlToPdf } from '../src/docs/pdf.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const i = args.indexOf('--release');
const check = args.includes('--check');

if (i >= 0 && (!args[i + 1] || args[i + 1].startsWith('--'))) {
  console.error('usage: npm run docs [-- --release <name>] [--check]');
  process.exit(1);
}
const releases = i >= 0 ? [args[i + 1]] : await allReleases(root);
for (const release of releases) {
  if (!existsSync(path.join(root, 'definitions', release))) {
    console.error(`release ${release}: definitions/${release} not found`);
    process.exit(1);
  }
}

// Build every release first, so a link error in any of them writes nothing.
const built = [];
let failed = false;
for (const release of releases) {
  const paths = await releasePaths(root, release);
  const result = await buildDocs(paths);
  if (result.errors.length) {
    console.error(`Requirement links (${release}):`);
    for (const e of result.errors) console.error(e);
    failed = true;
  }
  built.push({ release, paths, ...result });
}
if (failed) process.exit(1);

let stale = false;
for (const { release, paths, files, html } of built) {
  if (check) {
    const diff = await diffDocs(paths, files);
    if (diff.length) {
      for (const d of diff) console.error(d);
      stale = true;
    } else console.log(`docs for ${release} are up to date`);
  } else {
    await writeDocs(paths, files, await htmlToPdf(html));
    const out = path.relative(root, paths.out);
    const n = [...files.keys()].filter((f) => f.startsWith(`${out}/`)).length + 1;
    console.log(`wrote ${n} files to ${out}`);
    console.log(`answer key: ${path.relative(root, paths.answerKey)}/traceability.md`);
  }
}
if (stale) {
  console.error('run npm run docs');
  process.exit(1);
}
