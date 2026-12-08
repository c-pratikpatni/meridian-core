// Reads the LIVE seed records of a release (no store), for generated documents.
// `release` is a release object (its seed chain is used), a chain of folder names, or one folder name.
import { readSeedChain, seedChainOf } from '../engine/seed.js';

export async function readSeed(seedRoot, release) {
  const chain = typeof release === 'string' ? [release] : Array.isArray(release) ? release : seedChainOf(release);
  const { system, docs } = readSeedChain(seedRoot, chain);
  const records = new Map();
  for (const d of docs) {
    // allocateIds files have no ids: their records get numbers when the app starts, so they are not listed.
    if (d.fileKind !== 'LIVE' || d.allocateIds) continue;
    if (!records.has(d.application)) records.set(d.application, []);
    records.get(d.application).push(...d.records);
  }
  return { today: system.today, records };
}
