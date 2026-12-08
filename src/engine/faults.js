// The per-release fault switchboard. definitions/<release>/faults.yaml lists the planted defects a
// release carries; which of them are switched on is runtime state only (FaultSwitch). Never read
// by the docs generator and never rendered anywhere.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { releaseChain } from './definitions.js';
import { T24Error } from './errors.js';

const asList = (v) => (v === undefined || v === null ? [] : Array.isArray(v) ? v.map(String) : [String(v)]);

/** The faults of a release: its base chain's faults.yaml files in order; a leaf entry with an existing id replaces it. */
export async function loadFaults(dir) {
  const byId = new Map();
  for (const d of await releaseChain(dir)) {
    const file = path.join(d, 'faults.yaml');
    if (!existsSync(file)) continue;
    let doc;
    try {
      doc = parse(await readFile(file, 'utf8'));
    } catch (e) {
      throw new Error(`faults.yaml: ${e.message}`);
    }
    for (const raw of doc?.faults ?? []) {
      if (!raw || typeof raw.id !== 'string') throw new Error(`${path.basename(d)}/faults.yaml: fault without id`);
      byId.set(raw.id, {
        id: raw.id,
        title: String(raw.title ?? ''),
        bends: String(raw.bends ?? ''),
        scope: raw.scope === undefined || raw.scope === null ? null : String(raw.scope),
        violates: asList(raw.violates),
      });
    }
  }
  return [...byId.values()];
}

/** 'F1, f3' → ['F1','F3']; 'all' → 'all'; 'none' or blank → 'none'. */
export function parseFaultList(text) {
  const list = String(text ?? '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
  if (list.includes('ALL')) return 'all';
  if (!list.length || list.includes('NONE')) return 'none';
  return list;
}

export class FaultSwitch {
  #faults = new Map();
  #active = new Set();

  /** selection: 'all' | 'none' | 'F1,F3' | ['F1','F3']. Ids the release does not list are ignored (warned once). */
  constructor(faults, selection = 'none') {
    for (const f of faults) this.#faults.set(f.id, f);
    const sel = typeof selection === 'string' ? parseFaultList(selection) : selection;
    if (Array.isArray(sel)) {
      const unknown = sel.filter((id) => !this.#faults.has(id));
      if (unknown.length) console.warn(`FAULTS: ignoring ${unknown.join(', ')} (not in this release)`);
    }
    this.#apply(sel, false);
  }

  #apply(selection, strict) {
    const sel = typeof selection === 'string' ? parseFaultList(selection) : selection;
    if (sel === 'all') return this.#active = new Set(this.#faults.keys());
    if (sel === 'none') return this.#active = new Set();
    const ids = sel.map((id) => String(id).trim().toUpperCase());
    const unknown = ids.find((id) => !this.#faults.has(id));
    if (strict && unknown !== undefined) throw new T24Error(`UNKNOWN FAULT ${unknown}`);
    return this.#active = new Set(ids.filter((id) => this.#faults.has(id)));
  }

  /** Replaces the active set; throws UNKNOWN FAULT <id> (changing nothing) for an id not in known(). */
  set(selection) {
    this.#apply(selection, true);
    return this.active();
  }

  active() {
    return this.known().filter((id) => this.#active.has(id));
  }

  known() {
    return [...this.#faults.keys()];
  }

  /** True when the fault is active and, if it has a scope, appDef.application equals it. */
  check(id, appDef) {
    if (!this.#active.has(id)) return false;
    const scope = this.#faults.get(id).scope;
    return scope === null || appDef?.application === scope;
  }
}
