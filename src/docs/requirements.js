// Requirement files (requirements/<rel>/*.yaml) and the planted-exception list, along a release chain.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { reqList } from './rules.js';

const TYPES = ['Functional', 'Validation', 'Calculation', 'Security', 'Usability'];
const PRIORITIES = ['High', 'Medium', 'Low'];
const KINDS = ['untraced-requirement', 'orphan-rule', 'contradiction', 'contradicted-by-app', 'vague', 'duplicate'];
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const blank = (v) => v === undefined || v === null || String(v).trim() === '';

// One requirement file → { mod, entries } (entries: validated requirements or `{ id, withdrawn }`).
function readModule(raw, label, inherited, errors) {
  if (!raw || blank(raw.module)) {
    errors.push(`${label}: missing module`);
    return null;
  }
  const module = String(raw.module);
  const own = (k, fallback) => (raw[k] !== undefined && raw[k] !== null ? raw[k] : inherited ? inherited[k] : fallback);
  const mod = {
    module,
    title: own('title', module),
    intro: own('intro', ''),
    order: own('order', 999),
    illustrative: raw.illustrative !== undefined && raw.illustrative !== null ? raw.illustrative === true : inherited?.illustrative ?? false,
    file: inherited?.file ?? path.basename(label),
    requirements: inherited?.requirements ?? [],
  };
  const entries = [];
  for (const r of raw.requirements ?? []) {
    const id = blank(r?.id) ? '(no id)' : r.id;
    const err = (m) => errors.push(`${label}: ${id}: ${m}`);
    if (r?.withdrawn === true && !blank(r?.id)) {
      entries.push({ id: String(r.id), withdrawn: true, err });
      continue;
    }
    for (const k of ['id', 'title', 'statement', 'priority']) if (blank(r?.[k])) err(`missing ${k}`);
    const acceptance = Array.isArray(r?.acceptance) ? r.acceptance.map(String) : blank(r?.acceptance) ? [] : [String(r.acceptance)];
    if (!acceptance.length) err('missing acceptance');
    if (!TYPES.includes(r?.type)) err(`type must be one of ${TYPES.join(', ')}`);
    if (!blank(r?.priority) && !PRIORITIES.includes(r.priority)) err(`priority must be one of ${PRIORITIES.join(', ')}`);
    if (!blank(r?.id) && !new RegExp(`^REQ-${module}-\\d{3}$`).test(r.id)) err('id must be REQ-<MODULE>-NNN');
    if (blank(r?.id)) continue;
    entries.push({
      id: String(r.id),
      title: r.title ?? '',
      statement: r.statement ?? '',
      type: r.type,
      priority: r.priority,
      source: r.source ?? '',
      acceptance,
      illustrative: r.illustrative ?? mod.illustrative,
      module,
    });
  }
  return { mod, entries };
}

/**
 * Requirement folders of a release chain, root first, merged by id: a later folder's requirement
 * with a known id replaces it in place, `{ id, withdrawn: true }` removes it, a new id joins its
 * module (a new module file adds a chapter). `history` lists what the last folder added, changed
 * and withdrew relative to the ones before it.
 */
export async function loadRequirements(dirs) {
  const errors = [];
  const history = { added: [], changed: [], withdrawn: [] };
  const present = dirs.filter((d) => existsSync(d));
  if (!present.length) return { modules: [], byId: new Map(), history, errors: [`requirements folder ${dirs.at(-1)} not found`] };
  const modules = [];
  const byId = new Map();
  dirs.forEach((dir, level) => {
    if (!existsSync(dir)) return;
    const last = level === dirs.length - 1 && level > 0;
    const seen = new Set();
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.yaml')).sort()) {
      const label = level === 0 ? file : `${path.basename(dir)}/${file}`;
      let raw;
      try {
        raw = parse(readFileSync(path.join(dir, file), 'utf8'));
      } catch (e) {
        errors.push(`${label}: ${e.message}`);
        continue;
      }
      const inherited = level > 0 && raw && !blank(raw.module) ? modules.find((m) => m.module === String(raw.module)) : undefined;
      const read = readModule(raw, label, inherited, errors);
      if (!read) continue;
      const { mod, entries } = read;
      if (inherited) Object.assign(inherited, mod);
      else modules.push(mod);
      const target = inherited ?? mod;
      for (const e of entries) {
        if (seen.has(e.id)) {
          errors.push(`duplicate requirement id ${e.id}`);
          continue;
        }
        seen.add(e.id);
        const prior = byId.get(e.id);
        if (e.withdrawn) {
          if (!prior) {
            e.err('withdrawn requirement not found');
            continue;
          }
          byId.delete(e.id);
          const owner = modules.find((m) => m.module === prior.module);
          owner.requirements.splice(owner.requirements.indexOf(prior), 1);
          if (last) history.withdrawn.push(e.id);
          continue;
        }
        byId.set(e.id, e);
        if (prior) {
          const owner = modules.find((m) => m.module === prior.module);
          owner.requirements[owner.requirements.indexOf(prior)] = e;
          if (last) history.changed.push(e.id);
        } else {
          target.requirements.push(e);
          if (last) history.added.push(e.id);
        }
      }
    }
  });
  modules.sort((a, b) => a.order - b.order || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
  for (const k of Object.keys(history)) history[k].sort(cmp);
  return { modules, byId, history, errors };
}

/**
 * Planted lists of a release chain, root first: items inherit, a later item with a known id
 * replaces it in place, `remove: [ids]` drops items.
 */
export async function loadPlanted(files) {
  const errors = [];
  const present = files.filter((f) => existsSync(f));
  if (!present.length) return { items: [], errors: [`planted file ${files.at(-1)} not found`] };
  const items = [];
  files.forEach((file, level) => {
    if (!existsSync(file)) return;
    const label = level === 0 ? 'planted.yaml' : `${path.basename(path.dirname(file))}/planted.yaml`;
    let raw;
    try {
      raw = parse(readFileSync(file, 'utf8'));
    } catch (e) {
      errors.push(`${label}: ${e.message}`);
      return;
    }
    const list = Array.isArray(raw) ? raw : raw?.items ?? [];
    for (const it of list) {
      if (blank(it?.id)) {
        errors.push(`${label}: item without id`);
        continue;
      }
      if (!KINDS.includes(it.kind)) errors.push(`${label}: ${it.id}: kind must be one of ${KINDS.join(', ')}`);
      const item = {
        id: String(it.id),
        kind: it.kind,
        reqs: reqList(it.reqs),
        rule: blank(it.rule) ? null : String(it.rule),
        expected: it.expected ?? '',
      };
      const at = items.findIndex((x) => x.id === item.id);
      if (at < 0) items.push(item);
      else items[at] = item;
    }
    for (const id of (Array.isArray(raw) ? [] : raw?.remove ?? []).map(String)) {
      const at = items.findIndex((x) => x.id === id);
      if (at < 0) errors.push(`${label}: remove ${id}: no such item`);
      else items.splice(at, 1);
    }
  });
  return { items, errors };
}
