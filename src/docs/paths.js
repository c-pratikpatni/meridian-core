// Where every input and output of the documentation generator lives for one release. A release with
// a `base:` reads its inputs along the chain: lists are root first, except `docsSrc`, which is
// searched leaf first and ends with the shared docs-src folder.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { releaseChain } from '../engine/definitions.js';

export async function releasePaths(root, release) {
  const abs = path.resolve(root);
  const definitions = path.join(abs, 'definitions', release);
  const chain = (await releaseChain(definitions)).map((d) => path.basename(d));
  const keyOf = (name) => path.join(abs, 'docs', 'superpowers', 'answer-keys', name);
  return {
    root: abs,
    release,
    chain,
    definitions,
    requirements: chain.map((name) => path.join(abs, 'requirements', name)),
    seedRoot: path.join(abs, 'seed'),
    seedChain: chain,
    planted: chain.map((name) => path.join(keyOf(name), 'planted.yaml')),
    docsSrc: [...chain].reverse().map((name) => path.join(abs, 'docs-src', name)).concat(path.join(abs, 'docs-src')),
    testCases: path.join(abs, 'docs', 'test-cases', 'README.md'),
    out: path.join(abs, 'docs', 'generated', release),
    answerKey: keyOf(release),
  };
}

/** The first docs-src file at `relPath` along the chain (leaf first, shared last), or null. */
export function resolveDocsSrc(paths, relPath) {
  for (const dir of paths.docsSrc) {
    const file = path.join(dir, relPath);
    if (existsSync(file)) return file;
  }
  return null;
}

/** Every release under definitions/ (a folder with a release.yaml), each base before the releases built on it. */
export async function allReleases(root) {
  const defs = path.join(path.resolve(root), 'definitions');
  const names = existsSync(defs)
    ? readdirSync(defs, { withFileTypes: true }).filter((e) => e.isDirectory() && existsSync(path.join(defs, e.name, 'release.yaml'))).map((e) => e.name).sort()
    : [];
  const out = [];
  for (const name of names) {
    for (const d of await releaseChain(path.join(defs, name))) if (!out.includes(path.basename(d))) out.push(path.basename(d));
  }
  return out;
}
