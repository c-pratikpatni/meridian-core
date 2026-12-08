import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse } from 'yaml';
import { appDefOf } from './enquiry.js';

const HOOKS_DIR = fileURLToPath(new URL('../hooks/', import.meta.url));
const TYPES = ['text', 'number', 'amount', 'date', 'select', 'radio', 'lookup', 'display'];
const AUDIT_FIELDS = ['RECORD.STATUS', 'CURR.NO', 'INPUTTER', 'DATE.TIME', 'AUTHORISER', 'CO.CODE', 'DEPT.CODE', 'OVERRIDE'];

const reqsOf = (v) => (v === undefined || v === null ? [] : Array.isArray(v) ? v.map(String) : [String(v)]);

const titleCase = (n) => n.split('.').map((w) => w[0] + w.slice(1).toLowerCase()).join(' ');

async function readYaml(file, required = true) {
  let text;
  try {
    text = await readFile(file, 'utf8');
  } catch (e) {
    if (!required && e.code === 'ENOENT') return null;
    throw e;
  }
  try {
    return parse(text);
  } catch (e) {
    throw new Error(`${path.basename(file)}: ${e.message}`);
  }
}

async function yamlFiles(dir) {
  if (!existsSync(dir)) return [];
  return (await readdir(dir)).filter((f) => f.endsWith('.yaml')).sort().map((f) => path.join(dir, f));
}

function buildField(raw, tab, fileName) {
  const where = `${fileName}: field ${raw?.name}`;
  if (!raw || typeof raw.name !== 'string') throw new Error(`${fileName}: field without name in tab ${tab}`);
  if (!TYPES.includes(raw.type)) throw new Error(`${where}: unknown type "${raw.type}"`);
  const rules = (raw.rules ?? []).map((r) => ({ field: raw.name, ...r }));
  return {
    ...raw,
    name: raw.name,
    label: raw.label ?? titleCase(raw.name),
    type: raw.type,
    mandatory: raw.mandatory ?? false,
    multi: raw.multi ?? false,
    sub: raw.sub ?? false,
    labelIndex: raw.labelIndex ?? false,
    hot: raw.hot ?? false,
    rules,
    tab,
  };
}

const appKeyOf = (raw) => (raw.version ? `${raw.application},${raw.version}` : raw.application);

// An application file as parsed YAML: either a whole app (`application:`) or a patch onto an app of
// the base release (`patch: <APP,VERSION>`, see applyPatch).
async function readAppRaw(file) {
  const fileName = path.basename(file);
  const raw = await readYaml(file);
  if (raw?.patch !== undefined) {
    if (raw.application !== undefined) throw new Error(`${fileName}: has both "application" and "patch"`);
    return raw;
  }
  if (!raw?.application) throw new Error(`${fileName}: missing key "application"`);
  return raw;
}

async function buildAppFromRaw(raw, fileName) {
  const key = appKeyOf(raw);
  const fields = new Map();
  const tabs = [];
  for (const t of raw.tabs ?? []) {
    if (!t?.name) throw new Error(`${fileName}: tab without name`);
    const names = [];
    for (const rf of t.fields ?? []) {
      const f = buildField(rf, t.name, fileName);
      if (fields.has(f.name)) throw new Error(`${fileName}: field ${f.name}: duplicate`);
      fields.set(f.name, f);
      names.push(f.name);
    }
    tabs.push({ name: t.name, fields: names });
  }
  for (const n of AUDIT_FIELDS) {
    if (fields.has(n)) throw new Error(`${fileName}: field ${n}: reserved audit field`);
    fields.set(n, buildField({ name: n, type: 'display' }, 'Audit', fileName));
  }
  tabs.push({ name: 'Audit', fields: [...AUDIT_FIELDS] });

  let hooks = null;
  if (raw.hooks) {
    const mod = await import(pathToFileURL(path.join(HOOKS_DIR, `${raw.hooks}.js`)).href);
    hooks = mod.default ?? mod;
  }
  return {
    key,
    application: raw.application,
    version: raw.version ?? null,
    title: raw.title ?? raw.application,
    islamic: raw.islamic ?? false,
    conventional: raw.conventional ?? false,
    illustrative: raw.illustrative ?? false,
    // Replaces "Arrangement Architecture" in the illustrative banner (see illustrativeText).
    illustrativeBasis: raw.illustrativeBasis ?? null,
    seeOnly: raw.seeOnly ?? false,
    noReverse: raw.noReverse ?? false,
    versionField: raw.versionField ? { field: String(raw.versionField.field), value: String(raw.versionField.value) } : null,
    id: raw.id ?? {},
    noOfAuth: 1,
    enrichmentField: raw.enrichmentField ?? null,
    // Enquiries behind the E (unauthorised) and L (live) functions, when not <APPLICATION>.UNAUTH/.LIST.
    enquiries: raw.enquiries ?? {},
    tabs,
    fields,
    rules: raw.rules ?? [],
    hooks,
    description: raw.description ?? '',
    reqs: reqsOf(raw.reqs),
  };
}

// ---- Definition patch overlays (a release's application file with `patch: <APP,VERSION>`) ----

const SETTABLE = ['title', 'description', 'reqs', 'islamic', 'conventional', 'illustrative', 'illustrativeBasis',
  'seeOnly', 'noReverse', 'versionField', 'id', 'enrichmentField', 'enquiries', 'hooks', 'rules'];
const PATCH_OPS = ['set', 'addTabs', 'removeFields', 'moveFields', 'fields', 'addFields', 'addRules'];

function findField(raw, name) {
  for (const t of raw.tabs ?? []) {
    const i = (t.fields ?? []).findIndex((f) => f?.name === name);
    if (i >= 0) return { tab: t, index: i };
  }
  return null;
}

// Inserts item into list after the entry named `after` (end when absent).
function insertAfter(list, item, after, nameOf, fail) {
  if (after === undefined || after === null) {
    list.push(item);
    return;
  }
  const i = list.findIndex((x) => nameOf(x) === String(after));
  if (i < 0) fail(after);
  list.splice(i + 1, 0, item);
}

// Applies one overlay patch to a copy of the app's raw YAML; operations run in PATCH_OPS order.
function applyPatch(base, patch, fileName) {
  const raw = structuredClone(base);
  raw.tabs = (raw.tabs ?? []).map((t) => ({ ...t, fields: t.fields ?? [] }));
  const err = (op, name, msg) => new Error(`${fileName}: patch ${op} ${name}: ${msg}`);
  const tabNamed = (op, name, tab) => {
    const t = raw.tabs.find((x) => x.name === tab);
    if (!t) throw err(op, name, `unknown tab ${tab}`);
    return t;
  };
  const fieldNamed = (op, name) => {
    const hit = findField(raw, name);
    if (!hit) throw err(op, name, 'unknown field');
    return hit;
  };
  for (const k of Object.keys(patch)) {
    if (k !== 'patch' && !PATCH_OPS.includes(k)) throw new Error(`${fileName}: patch ${patch.patch}: unknown operation ${k}`);
  }
  for (const [k, v] of Object.entries(patch.set ?? {})) {
    if (!SETTABLE.includes(k)) throw err('set', k, 'unknown key');
    raw[k] = structuredClone(v);
  }
  for (const t of patch.addTabs ?? []) {
    if (raw.tabs.some((x) => x.name === t.name)) throw err('addTabs', t.name, 'duplicate tab');
    insertAfter(raw.tabs, { name: t.name, fields: [] }, t.after, (x) => x.name, (a) => { throw err('addTabs', t.name, `unknown tab ${a}`); });
  }
  for (const name of patch.removeFields ?? []) {
    const { tab, index } = fieldNamed('removeFields', name);
    tab.fields.splice(index, 1);
  }
  for (const m of patch.moveFields ?? []) {
    const { tab, index } = fieldNamed('moveFields', m.field);
    const to = tabNamed('moveFields', m.field, m.tab);
    const [f] = tab.fields.splice(index, 1);
    insertAfter(to.fields, f, m.after, (x) => x?.name, (a) => { throw err('moveFields', m.field, `unknown field ${a}`); });
  }
  for (const [name, change] of Object.entries(patch.fields ?? {})) {
    const { tab, index } = fieldNamed('fields', name);
    tab.fields[index] = { ...tab.fields[index], ...structuredClone(change) };
  }
  for (const a of patch.addFields ?? []) {
    const name = a.field?.name;
    if (findField(raw, name)) throw err('addFields', name, 'duplicate field');
    const to = tabNamed('addFields', name, a.tab);
    insertAfter(to.fields, structuredClone(a.field), a.after, (x) => x?.name, (x) => { throw err('addFields', name, `unknown field ${x}`); });
  }
  for (const [name, rules] of Object.entries(patch.addRules ?? {})) {
    if (name === 'RECORD') {
      raw.rules = [...(raw.rules ?? []), ...structuredClone(rules)];
      continue;
    }
    const { tab, index } = fieldNamed('addRules', name);
    const f = tab.fields[index];
    tab.fields[index] = { ...f, rules: [...(f.rules ?? []), ...structuredClone(rules)] };
  }
  return raw;
}

// `compute: <hooksModule>.<fn>` → the function exported by src/hooks/<hooksModule>.js, named or on
// its default hooks object.
async function resolveCompute(spec, fileName) {
  const [modName, fnName, ...extra] = String(spec).split('.');
  if (!modName || !fnName || extra.length) throw new Error(`${fileName}: compute "${spec}" must be <module>.<function>`);
  let mod;
  try {
    mod = await import(pathToFileURL(path.join(HOOKS_DIR, `${modName}.js`)).href);
  } catch (e) {
    if (e?.code === 'ERR_MODULE_NOT_FOUND') throw new Error(`${fileName}: compute "${spec}": unknown hooks module ${modName}`);
    throw e;
  }
  const fn = mod[fnName] ?? mod.default?.[fnName];
  if (typeof fn !== 'function') throw new Error(`${fileName}: compute "${spec}": hooks module ${modName} has no function ${fnName}`);
  return fn;
}

async function buildEnquiry(file) {
  const fileName = path.basename(file);
  const raw = await readYaml(file);
  if (!raw?.name) throw new Error(`${fileName}: missing key "name"`);
  const computeFn = raw.compute ? await resolveCompute(raw.compute, fileName) : undefined;
  return {
    ...raw,
    ...(computeFn ? { computeFn } : {}),
    illustrative: raw.illustrative ?? false,
    file: raw.file ?? 'LIVE',
    columns: raw.columns ?? [],
    selection: raw.selection ?? [],
    drilldowns: raw.drilldowns ?? [],
  };
}

// An enquiry column or selection must be @ID or a field of the enquiry's application.
function checkColumns(enq, apps, fileName) {
  if (enq.compute) return;
  const release = { apps };
  const check = (application, names, what) => {
    const appDef = application ? appDefOf(release, application) : null;
    if (!appDef) return;
    for (const n of names) {
      if (n !== '@ID' && !appDef.fields.has(n)) throw new Error(`${fileName}: ${what} ${n} is not a field of ${application}`);
    }
  };
  check(enq.application, enq.columns.map((c) => c.field), 'column');
  check(enq.application, enq.selection, 'selection');
  for (const s of enq.sections ?? []) check(s.application, (s.columns ?? []).map((c) => c.field), 'column');
}

// id.sequence: <APPLICATION> allocates from that application's sequence. Every application in a
// sequence gets id.sequenceApps (all of them), so the allocator treats ids in any of them as in use.
function linkSequences(apps, appFiles) {
  const groups = new Map();
  for (const a of apps.values()) {
    const seq = a.id.sequence;
    if (seq === undefined) continue;
    if (![...apps.values()].some((o) => o.application === seq)) {
      throw new Error(`${appFiles.get(a.key)}: id.sequence ${seq} is not an application`);
    }
    if (!groups.has(seq)) groups.set(seq, new Set([seq]));
    groups.get(seq).add(a.application);
  }
  for (const a of apps.values()) {
    const g = groups.get(a.id.sequence ?? a.application);
    if (g) a.id = { ...a.id, sequenceApps: [...g] };
  }
}

// The release folders from the root release to `dir` (absolute paths): each release.yaml `base:`
// names a sibling folder whose definitions this release builds on.
export async function releaseChain(dir) {
  const chain = [path.resolve(dir)];
  for (;;) {
    const meta = (await readYaml(path.join(chain[0], 'release.yaml'), false)) ?? {};
    if (meta.base === undefined || meta.base === null) return chain;
    const name = path.basename(chain[0]);
    const next = path.join(path.dirname(chain[0]), String(meta.base));
    if (chain.includes(next)) {
      throw new Error(`${name}: base cycle ${[...chain].reverse().concat(next).map((d) => path.basename(d)).join(' -> ')}`);
    }
    if (!existsSync(next)) throw new Error(`${name}: base ${meta.base} not found (looked for ${next})`);
    chain.unshift(next);
  }
}

// Raw application YAML along the chain: each folder adds new apps, then applies its patches in
// file order. Returns key → { raw, file } (file: the last file that defined or patched the app).
async function readAppsAlongChain(chain) {
  const raws = new Map();
  for (const dir of chain) {
    const patches = [];
    for (const f of await yamlFiles(path.join(dir, 'applications'))) {
      const fileName = path.basename(f);
      const raw = await readAppRaw(f);
      if (raw.patch !== undefined) {
        patches.push({ raw, fileName });
        continue;
      }
      const key = appKeyOf(raw);
      if (raws.has(key)) throw new Error(`${fileName}: duplicate application ${key}`);
      raws.set(key, { raw, file: fileName });
    }
    for (const { raw: patch, fileName } of patches) {
      const key = String(patch.patch);
      const target = raws.get(key);
      if (!target) throw new Error(`${fileName}: patch ${key}: unknown application`);
      raws.set(key, { raw: applyPatch(target.raw, patch, fileName), file: fileName });
    }
  }
  return raws;
}

export async function loadRelease(dir) {
  const chain = await releaseChain(dir);
  const metas = [];
  for (const d of chain) metas.push((await readYaml(path.join(d, 'release.yaml'), false)) ?? {});
  const meta = metas.at(-1);
  const inherited = (k) => metas.findLast((m) => m[k] !== undefined && m[k] !== null)?.[k];
  const folder = path.basename(chain.at(-1));

  const apps = new Map();
  const appFiles = new Map();
  for (const [key, { raw, file }] of await readAppsAlongChain(chain)) {
    apps.set(key, await buildAppFromRaw(raw, file));
    appFiles.set(key, file);
  }
  linkSequences(apps, appFiles);
  const enquiries = new Map();
  const enquiryFiles = new Map();
  for (const d of chain) {
    for (const f of await yamlFiles(path.join(d, 'enquiries'))) {
      const e = await buildEnquiry(f);
      enquiryFiles.set(e.name, path.basename(f));
      enquiries.set(e.name, e);
    }
  }
  for (const e of enquiries.values()) checkColumns(e, apps, enquiryFiles.get(e.name));
  let m = {};
  for (const d of chain) m = (await readYaml(path.join(d, 'menus.yaml'), false)) ?? m;
  return {
    name: meta.name ?? folder,
    label: inherited('label') ?? meta.name ?? folder,
    bankName: inherited('bankName') ?? '',
    reqs: reqsOf(inherited('reqs')),
    base: meta.base === undefined || meta.base === null ? null : String(meta.base),
    chain: chain.map((d) => path.basename(d)),
    toolbar: Object.assign({}, ...metas.map((x) => x.toolbar ?? {})),
    apps,
    enquiries,
    menus: { conventional: m.conventional ?? [], islamic: m.islamic ?? [] },
  };
}
