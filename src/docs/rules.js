// Rule keys, rule descriptions and menu reachability, read from the loaded definitions.
import { getCheck, linkOf } from '../engine/checks.js';
import { parseCommand } from '../engine/commands.js';

export const reqList = (v) => (v === undefined || v === null ? [] : Array.isArray(v) ? v.map(String) : [String(v)]);

/** Every rule of an application: field rules in field order, then record rules, each with its key. */
export function listRules(appDef) {
  const seen = new Map();
  const out = [];
  const add = (field, rule) => {
    const base = `${appDef.key}/${field ?? 'RECORD'}/${rule.check}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    out.push({ key: n > 1 ? `${base}#${n}` : base, appKey: appDef.key, field, rule });
  };
  for (const [name, fd] of appDef.fields) for (const r of fd.rules ?? []) add(name, r);
  for (const r of appDef.rules ?? []) add(null, r);
  return out;
}

function resolveCheck(appDef, name) {
  const dot = name.indexOf('.');
  return dot >= 0 ? appDef.hooks?.checks?.[name.slice(dot + 1)] : getCheck(name);
}

/** The check's own description, or the check name when the check or its describe() is missing. */
export function describeRule(appDef, rule) {
  const c = resolveCheck(appDef, rule.check);
  return typeof c?.describe === 'function' ? c.describe(rule, appDef) : rule.check;
}

/** The message a rule raises: its own error/override text, else the check's built-in text after the field's link label. */
export function ruleMessage(appDef, rule) {
  if (rule.override ?? rule.error) return rule.override ?? rule.error;
  const c = resolveCheck(appDef, rule.check);
  if (c?.text === undefined) return '';
  const text = typeof c.text === 'function' ? c.text(rule, appDef) : c.text;
  const fields = c.messageFields ? c.messageFields(rule) : [rule.field];
  return fields.map((f) => [linkOf(appDef.fields.get(f)), text].filter(Boolean).join(' ')).join(' / ');
}

/** Every menu leaf, depth first, with its path of labels. */
export function menuEntries(release) {
  const out = [];
  const walk = (side, items, trail) => {
    for (const it of items ?? []) {
      const path = [...trail, it.label];
      if (it.children) walk(side, it.children, path);
      if (it.command) out.push({ side, path, command: it.command });
    }
  };
  walk('conventional', release.menus.conventional, []);
  walk('islamic', release.menus.islamic, []);
  return out;
}

/** Menu column headings as the app's menu page shows them. */
export const MENU_COLUMNS = { conventional: 'Conventional', islamic: 'Islamic' };

/** A menu entry's path as a user reads it, starting with its column. */
export const menuPath = (entry) => [MENU_COLUMNS[entry.side], ...entry.path].join(' ▸ ');

/** Applications a user can reach from the menus, directly or through an enquiry's open links. */
export function menuApps(release) {
  const found = new Map();
  const add = (key, entry, via) => {
    if (!key || !release.apps.has(key)) return;
    if (!found.has(key)) found.set(key, []);
    found.get(key).push({ side: entry.side, path: entry.path, command: entry.command, via });
  };
  for (const e of menuEntries(release)) {
    const cmd = parseCommand(e.command);
    if (cmd.type === 'APP') {
      add(cmd.version ? `${cmd.app},${cmd.version}` : cmd.app, e, null);
    } else if (cmd.type === 'ENQ') {
      const enq = release.enquiries.get(cmd.name);
      if (!enq) continue;
      const targets = [enq.open, ...Object.values(enq.openBy?.versions ?? {}), ...(enq.sections ?? []).map((s) => s.open)];
      for (const t of targets) add(t, e, cmd.name);
    }
  }
  return new Map([...found].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

export const guideFileName = (appKey) => `${appKey.toLowerCase().replace(/,/g, '-')}.md`;

export const commandText = (command) => command.replace(/ F3$/, '');
