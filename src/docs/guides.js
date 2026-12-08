// One screen guide per application reachable from the menus. Describes intended behaviour only.
import { ROLE_FUNCTIONS } from '../engine/roles.js';
import { listRules, describeRule, ruleMessage, menuPath, menuApps, guideFileName, commandText } from './rules.js';

export const ILLUSTRATIVE = "Illustrative: this screen is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.";

const FN_NAMES = { I: 'Input', A: 'Authorise', S: 'See', D: 'Delete', R: 'Reverse', V: 'Verify', H: 'Hold', E: 'Unauthorised list', L: 'Live list' };
const yn = (b) => (b ? 'Yes' : 'No');
const uniq = (a) => [...new Set(a)];

function idLine(id = {}) {
  if (id.manual) return 'ID format: entered by the user';
  if (id.format === '{SEQ}' && id.start !== undefined) return `ID format: next number from ${id.start}`;
  return `ID format: ${id.format ?? 'allocated by the system'}`;
}

function companiesLine(appDef, seed) {
  const want = appDef.islamic ? 'Y' : appDef.conventional ? 'N' : null;
  if (!want) return 'Companies: All companies';
  const names = [...(seed.records.get('COMPANY') ?? [])].filter((c) => c.ISLAMIC === want).sort((a, b) => (a.id < b.id ? -1 : 1)).map((c) => c.NAME);
  return `Companies: ${names.length ? names.join(', ') : 'None'}`;
}

function functionsTable(appDef) {
  let fns = appDef.seeOnly ? ['S', 'V', 'E', 'L'] : ['I', 'A', 'S', 'D', 'R', 'V', 'H', 'E', 'L'];
  if (appDef.noReverse) fns = fns.filter((f) => f !== 'R');
  const roles = ['INPUTTER', 'AUTHORISER', 'SENIOR'];
  return { table: { head: ['Function', 'Inputter', 'Authoriser', 'Senior'], rows: fns.map((f) => [`${f} ${FN_NAMES[f]}`, ...roles.map((r) => yn(ROLE_FUNCTIONS[r].includes(f)))]) } };
}

function lifecycleText(appDef, hasSenior) {
  if (appDef.seeOnly) return 'This screen is see-only: records are viewed and listed (S, V, E, L) but cannot be entered, authorised or changed here.';
  const parts = [
    'A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold.',
    'It becomes LIVE when a different user authorises it.',
  ];
  if (hasSenior) parts.push('An override marked for a senior authoriser needs a SENIOR user to authorise the record.');
  if (!appDef.noReverse) parts.push('A live record is reversed with the R function; the reversal is RNAU until it is authorised.');
  return parts.join(' ');
}

function guidePage(release, seed, key, appDef, entries) {
  const blocks = [];
  if (appDef.illustrative) blocks.push({ note: ILLUSTRATIVE });
  if (appDef.description) blocks.push({ p: appDef.description });
  const menu = uniq(entries.map((e) => `Menu: ${menuPath(e)}${e.via ? ` (View from ${release.enquiries.get(e.via)?.title ?? e.via})` : ''}`));
  const direct = uniq(entries.filter((e) => !e.via).map((e) => commandText(e.command)));
  const commands = (direct.length ? direct : uniq(entries.map((e) => commandText(e.command)))).map((c) => `Command: \`${c}\``);
  blocks.push({ h: 2, text: 'Where to find it' }, { list: [...menu, ...commands, idLine(appDef.id), companiesLine(appDef, seed)] });
  blocks.push({ h: 2, text: 'Functions' }, functionsTable(appDef));

  const tabs = appDef.tabs.filter((t) => t.name !== 'Audit').map((t) => ({ t, fds: t.fields.map((n) => appDef.fields.get(n)).filter((f) => !f.secret) })).filter((x) => x.fds.length);
  if (tabs.length) blocks.push({ h: 2, text: 'Fields' });
  for (const { t, fds } of tabs) {
    blocks.push({ h: 3, text: t.name }, { table: { head: ['Label', 'Field', 'Type', 'Mandatory', 'Lookup', 'Default', 'Max length'], rows: fds.map((f) => [f.label, f.name, f.type, yn(f.mandatory), f.lookup ?? '', f.default ?? '', f.maxLength ?? '']) } });
  }

  const rules = listRules(appDef);
  const label = (r) => (r.field ? appDef.fields.get(r.field)?.label ?? r.field : 'Record');
  const checks = rules.filter((r) => !r.rule.override);
  const overrides = rules.filter((r) => r.rule.override);
  if (checks.length) blocks.push({ h: 2, text: 'Validation rules' }, { table: { head: ['Field', 'Message', 'Rule'], rows: checks.map((r) => [label(r), ruleMessage(appDef, r.rule), describeRule(appDef, r.rule)]) } });
  if (overrides.length) blocks.push({ h: 2, text: 'Overrides' }, { table: { head: ['Field', 'Message', 'Senior authoriser'], rows: overrides.map((r) => [label(r), r.rule.override, yn(r.rule.senior)]) } });

  blocks.push({ h: 2, text: 'Lifecycle' }, { p: lifecycleText(appDef, overrides.some((r) => r.rule.senior)) });
  return { path: `guides/${guideFileName(key)}`, title: `${appDef.title} (${key})`, blocks };
}

export function guidePages(release, seed) {
  const pages = [];
  for (const [key, entries] of menuApps(release)) pages.push(guidePage(release, seed, key, release.apps.get(key), entries));
  return pages.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}
