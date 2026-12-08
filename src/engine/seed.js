// Loads seed/<release>/*.yaml into a store. Seed records are written directly (no validation).
// A file with `allocateIds: true` has records without ids: each gets the next id from the
// application's own allocator (e.g. ACCOUNT numbers with their check digit), in file order.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { parseT24Date } from './dates.js';
import { allocateId } from './ids.js';
import { appDefOf } from './enquiry.js';

const LIVE_DEFAULTS = {
  'CURR.NO': '1',
  INPUTTER: '1_SEED_BROWSERTC',
  AUTHORISER: '1_AUTHOR1_BROWSERTC',
  'CO.CODE': 'BH0010001',
  'DATE.TIME': '2612010900',
};
const FILES = ['LIVE', 'NAU', 'HIS'];

// YAML turns 1001 or 20261203 into numbers; the store keeps every value as a string.
function str(v) {
  if (Array.isArray(v)) return v.map(str);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, str(x)]));
  return v === null || v === undefined ? v : String(v);
}

function readYaml(file) {
  try {
    return parse(readFileSync(file, 'utf8')) ?? {};
  } catch (e) {
    throw new Error(`${path.basename(file)}: ${e.message}`);
  }
}

function liveRecord(fields) {
  const r = { ...LIVE_DEFAULTS, ...fields };
  delete r['RECORD.STATUS'];
  return r;
}

function nauRecord(store, app, id, fields, fileName) {
  if (!fields.INPUTTER) throw new Error(`${fileName}: NAU record ${id} needs its own INPUTTER`);
  const live = store.get(app, 'LIVE', id);
  const r = {
    'RECORD.STATUS': 'INAU',
    'CURR.NO': String((Number(live?.['CURR.NO']) || 0) + 1),
    'CO.CODE': LIVE_DEFAULTS['CO.CODE'],
    'DATE.TIME': LIVE_DEFAULTS['DATE.TIME'],
    ...fields,
  };
  return r;
}

// The seed folders of a release, root first. The leaf folder is always the release's own name
// (the definitions folder and the seed folder share it); a base keeps its folder name.
export function seedChainOf(release) {
  const chain = release.chain?.length ? release.chain : [release.name];
  return [...chain.slice(0, -1), release.name];
}

// Reads seed/<chain...> into one merged seed, root first. system.yaml merges key by key (and
// `sequences` merges by key). A file in a later folder with the same file name as an earlier one is
// an overlay: it upserts records by id (fields merge), and `remove: [ids]` deletes records.
// Any other file name adds a new file.
export function readSeedChain(seedRoot, chain) {
  const leaf = chain.at(-1);
  let system = {};
  let hasSystem = false;
  const docs = new Map();
  for (const name of chain) {
    const dir = path.join(seedRoot, name);
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.yaml')).sort() : [];
    for (const f of files) {
      const doc = readYaml(path.join(dir, f));
      if (f === 'system.yaml') {
        hasSystem = true;
        system = { ...system, ...doc, sequences: { ...system.sequences, ...doc.sequences } };
        continue;
      }
      if (!doc.application) throw new Error(`${f}: missing key "application"`);
      const fileKind = doc.file ?? 'LIVE';
      if (!FILES.includes(fileKind)) throw new Error(`${f}: unknown file "${doc.file}"`);
      const prior = docs.get(f);
      if (!prior) {
        if (doc.remove) throw new Error(`${name}/${f}: remove needs a base file of the same name`);
        docs.set(f, { file: f, application: doc.application, fileKind, allocateIds: !!doc.allocateIds, records: (doc.records ?? []).map((r) => str(r)) });
        continue;
      }
      if (doc.application !== prior.application || fileKind !== prior.fileKind) {
        throw new Error(`${name}/${f}: overlay is for ${doc.application} ${fileKind} but the base file is ${prior.application} ${prior.fileKind}`);
      }
      if (prior.allocateIds || doc.allocateIds) throw new Error(`${name}/${f}: a file that allocates ids cannot be overlaid`);
      for (const raw of doc.records ?? []) {
        const rec = str(raw);
        if (rec.id === undefined || rec.id === null || rec.id === '') throw new Error(`${name}/${f}: record without id`);
        const at = prior.records.findIndex((r) => r.id === rec.id);
        if (at < 0) prior.records.push(rec);
        else prior.records[at] = { ...prior.records[at], ...rec };
      }
      for (const id of (doc.remove ?? []).map(String)) {
        const at = prior.records.findIndex((r) => r.id === id);
        if (at < 0) throw new Error(`${name}/${f}: remove ${id}: no such record`);
        prior.records.splice(at, 1);
      }
    }
  }
  if (!hasSystem) throw new Error(`seed ${leaf}: system.yaml missing`);
  const today = parseT24Date(String(system.today ?? ''));
  if (!today) throw new Error(`seed ${leaf}: system.yaml: invalid today "${system.today}"`);
  const hostDate = parseT24Date(String(system.hostDate ?? today));
  if (!hostDate) throw new Error(`seed ${leaf}: system.yaml: invalid hostDate "${system.hostDate}"`);
  return { system: { today, hostDate, sequences: system.sequences }, docs: [...docs.values()] };
}

export function seedRelease(store, release, seedDir) {
  const { system, docs } = readSeedChain(seedDir, seedChainOf(release));
  const { today } = system;
  for (const d of docs) {
    if (d.allocateIds && !appDefOf(release, d.application)) throw new Error(`${d.file}: allocateIds needs application ${d.application} defined`);
  }
  // LIVE first so NAU records can continue the live CURR.NO.
  const ordered = [...docs].sort((a, b) => (a.fileKind === 'NAU') - (b.fileKind === 'NAU'));

  store.transaction(() => {
    store.wipe();
    for (const doc of ordered) {
      const f = doc.file;
      for (const raw of doc.records) {
        let { id, ...fields } = raw;
        if (doc.allocateIds) {
          if (id !== undefined) throw new Error(`${f}: record ${id} has an id but the file allocates ids`);
          id = allocateId(store, appDefOf(release, doc.application), today);
        }
        if (id === undefined || id === null || id === '') throw new Error(`${f}: record without id`);
        const rec = doc.fileKind === 'NAU' ? nauRecord(store, doc.application, id, fields, f) : liveRecord(fields);
        store.put(doc.application, doc.fileKind, id, rec);
      }
    }
    store.setSystem('TODAY', today);
    store.setSystem('HOST.DATE', system.hostDate);
    for (const [key, next] of Object.entries(system.sequences ?? {})) store.setSequence(key, Number(next) - 1);
  });
}
