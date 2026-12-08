// The "what's new" page of a release with a base: the merged base compared with the release, as a
// user of the screens sees it (screens, fields, tabs, rule messages, menus, toolbar texts and the
// product parameters of the code tables). Requirement links and descriptions are not compared.
import { appDefOf } from '../engine/enquiry.js';
import { toolbarTexts } from '../web/render/contract.js';
import { listRules, ruleMessage, menuEntries, menuPath, commandText } from './rules.js';

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const show = (v) => (Array.isArray(v) ? v.join(', ') : v === undefined || v === null ? '' : String(v));
const groupDigits = (v) => v.replace(/^(-?)(\d+)/, (_, sign, i) => sign + i.replace(/\B(?=(\d{3})+$)/g, ','));
const capital = (s) => s.charAt(0) + s.slice(1).toLowerCase();
const screenName = (key, appDef) => `${appDef.title} (${key})`;

/** Fields a user can see, in tab order, each with its tab. */
function visibleFields(appDef) {
  const out = new Map();
  for (const t of appDef.tabs) {
    if (t.name === 'Audit') continue;
    for (const n of t.fields) {
      const f = appDef.fields.get(n);
      if (f && !f.secret) out.set(n, { ...f, tab: t.name });
    }
  }
  return out;
}

const tabNames = (appDef) => appDef.tabs.map((t) => t.name).filter((n) => n !== 'Audit');

const kindOf = (rule) => (rule.override ? (rule.senior ? 'override, needs a senior authoriser' : 'override') : 'error');

function rulesByKey(appDef) {
  const label = (r) => (r.field ? appDef.fields.get(r.field)?.label ?? r.field : 'Record');
  return new Map(listRules(appDef).map((r) => [r.key, { label: label(r), message: ruleMessage(appDef, r.rule), kind: kindOf(r.rule) }]));
}

/** Bullets for one screen present in both releases, in a fixed order of kinds. */
function screenChanges(oldApp, newApp) {
  const oldF = visibleFields(oldApp);
  const newF = visibleFields(newApp);
  const renamed = [];
  const added = [];
  const moved = [];
  for (const [n, f] of newF) {
    const o = oldF.get(n);
    if (!o) {
      added.push(`New field: ${f.label} (${n}), tab ${f.tab}, ${f.mandatory ? 'mandatory' : 'optional'}`);
      continue;
    }
    if (o.label !== f.label) renamed.push(`Label renamed: "${o.label}" → "${f.label}" (${n})`);
    if (o.tab !== f.tab) moved.push(`Moved field: ${f.label} (${n}) from tab ${o.tab} to tab ${f.tab}`);
  }
  const removed = [...oldF].filter(([n]) => !newF.has(n)).map(([n, f]) => `Removed field: ${f.label} (${n}), tab ${f.tab}`);
  const oldTabs = tabNames(oldApp);
  const newTabs = tabNames(newApp);
  const tabs = [
    ...newTabs.filter((t) => !oldTabs.includes(t)).map((t) => `New tab: ${t}`),
    ...oldTabs.filter((t) => !newTabs.includes(t)).map((t) => `Removed tab: ${t}`),
  ];

  const oldR = rulesByKey(oldApp);
  const newR = rulesByKey(newApp);
  const newRules = [];
  const changed = [];
  for (const [key, r] of newR) {
    const o = oldR.get(key);
    if (!o) {
      newRules.push(`New rule on ${r.label}: ${r.message} (${r.kind})`);
      continue;
    }
    if (o.message !== r.message) changed.push(`Changed message on ${r.label}: "${o.message}" → "${r.message}"`);
    if (o.kind !== r.kind) changed.push(`Changed rule on ${r.label}: ${r.message} (${o.kind}) → (${r.kind})`);
  }
  const removedRules = [...oldR].filter(([key]) => !newR.has(key)).map(([, r]) => `Removed rule on ${r.label}: ${r.message} (${r.kind})`);
  return [...renamed, ...added, ...removed, ...moved, ...tabs, ...newRules, ...removedRules, ...changed];
}

function menuChanges(base, release) {
  const items = (rel) => menuEntries(rel).map((e) => `${menuPath(e)} (\`${commandText(e.command)}\`)`);
  const oldM = items(base);
  const newM = items(release);
  return [
    ...newM.filter((k) => !oldM.includes(k)).map((k) => `New menu item: ${k}`),
    ...oldM.filter((k) => !newM.includes(k)).map((k) => `Removed menu item: ${k}`),
  ];
}

function toolbarChanges(base, release) {
  const old = new Map(toolbarTexts(base));
  return toolbarTexts(release).filter(([a, text]) => old.get(a) !== text).map(([a, text]) => `${capital(a)} button: "${old.get(a)}" → "${text}"`);
}

function parameterChanges(baseRelease, release, baseSeed, seed, tableConfig) {
  const tables = Array.isArray(tableConfig) ? tableConfig : tableConfig?.tables ?? [];
  const out = [];
  for (const t of tables) {
    const appDef = appDefOf(release, t.application) ?? appDefOf(baseRelease, t.application);
    if (!appDef) continue;
    const name = t.title ?? appDef.title;
    const fields = [...visibleFields(appDef).values()];
    const value = (f, rec) => {
      const v = show(rec[f.name]);
      if (v === '') return '(blank)';
      return f.type === 'amount' ? groupDigits(v) : v;
    };
    const oldRecs = new Map((baseSeed.records.get(t.application) ?? []).map((r) => [String(r.id), r]));
    const newRecs = new Map((seed.records.get(t.application) ?? []).map((r) => [String(r.id), r]));
    const ids = [...new Set([...oldRecs.keys(), ...newRecs.keys()])].sort(cmp);
    for (const id of ids) {
      const o = oldRecs.get(id);
      const n = newRecs.get(id);
      if (!o) out.push(`${name} ${id}: new record`);
      else if (!n) out.push(`${name} ${id}: record removed`);
      else for (const f of fields) {
        if (show(o[f.name]) !== show(n[f.name])) out.push(`${name} ${id}: ${f.label} ${value(f, o)} → ${value(f, n)}`);
      }
    }
  }
  return out;
}

export function whatsNewPage(baseRelease, release, baseSeed, seed, tableConfig) {
  const keys = (rel) => [...rel.apps.keys()].sort(cmp);
  const blocks = [{ p: `Changes in release ${release.label} compared with release ${baseRelease.label}.` }];
  const section = (text, list) => {
    if (list.length) blocks.push({ h: 2, text }, { list });
  };
  const before = blocks.length;

  section('New screens', keys(release).filter((k) => !baseRelease.apps.has(k)).map((k) => screenName(k, release.apps.get(k))));
  section('Removed screens', keys(baseRelease).filter((k) => !release.apps.has(k)).map((k) => screenName(k, baseRelease.apps.get(k))));
  const changed = [];
  for (const k of keys(release)) {
    if (!baseRelease.apps.has(k)) continue;
    const list = screenChanges(baseRelease.apps.get(k), release.apps.get(k));
    if (list.length) changed.push({ h: 3, text: screenName(k, release.apps.get(k)) }, { list });
  }
  if (changed.length) blocks.push({ h: 2, text: 'Changed screens' }, ...changed);
  section('Menus', menuChanges(baseRelease, release));
  section('Toolbar', toolbarChanges(baseRelease, release));
  section('Product parameters', parameterChanges(baseRelease, release, baseSeed, seed, tableConfig));

  if (blocks.length === before) blocks.push({ p: 'No changes to screens, menus, the toolbar or product parameters.' });
  return { path: `whats-new-${release.name}.md`, title: `What's new in release ${release.label}`, blocks };
}
