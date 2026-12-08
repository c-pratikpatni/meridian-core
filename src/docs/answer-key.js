// The traceability answer key: requirement → rules/fields → screens → test cases, plus the planted problems.
// Never fed to AI Lens; written under docs/superpowers/answer-keys/<release>/.
import { toMarkdown } from './render.js';

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const uniqSorted = (xs) => [...new Set(xs)].sort(cmp);
const ENGINE_WIDE = '(engine-wide)';
const HEAD = ['ID', 'Title', 'Rules', 'Fields / apps', 'Screens', 'Test cases', 'Status', 'Planted'];

const messageOf = (rule) => rule.error ?? rule.override ?? '';
const ruleCell = (r) => (messageOf(r.rule) ? `${r.key} — ${messageOf(r.rule)}` : r.key);

function requirementRows(release, requirements, planted, trace) {
  const rows = [];
  for (const mod of requirements.modules) {
    for (const req of mod.requirements) {
      const s = trace.byReq.get(req.id) ?? { rules: [], fields: [], apps: [], release: false, testCases: [] };
      const screens = uniqSorted([...s.rules.map((r) => r.appKey), ...s.fields.map((f) => f.appKey), ...s.apps]);
      if (s.release) screens.push(ENGINE_WIDE);
      const traced = s.rules.length || s.fields.length || s.apps.length || s.release;
      rows.push([
        req.id,
        req.title,
        s.rules.map(ruleCell).join('; '),
        [...s.fields.map((f) => `${f.appKey}/${f.field}`), ...s.apps].join('; '),
        screens.join('; '),
        s.testCases.join(', '),
        traced ? 'traced' : 'untraced (planted)',
        planted.items.filter((it) => it.reqs.includes(req.id)).map((it) => it.id).join(', '),
      ]);
    }
  }
  return rows;
}

const csvField = (v) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function traceabilityFiles({ release, requirements, planted, trace }) {
  const rows = requirementRows(release, requirements, planted, trace);
  const orphanRows = trace.orphans.map((o) => [
    o.key,
    o.appKey,
    o.field ?? '',
    messageOf(o.rule),
    planted.items.filter((it) => it.rule === o.key).map((it) => it.id).join(', '),
  ]);
  const plantedRows = planted.items.map((it) => [it.id, it.kind, [...it.reqs, ...(it.rule ? [it.rule] : [])].join('; '), it.expected]);
  const page = {
    path: 'traceability.md',
    title: `Traceability matrix — release ${release.label} (answer key — not for AI Lens)`,
    blocks: [
      { h: 2, text: 'Requirements' },
      { table: { head: HEAD, rows } },
      { h: 2, text: 'Orphan rules' },
      { table: { head: ['Rule', 'Application', 'Field', 'Message', 'Planted'], rows: orphanRows } },
      { h: 2, text: 'Planted problems' },
      { table: { head: ['ID', 'Kind', 'Requirements / rule', 'What agent A should report'], rows: plantedRows } },
    ],
  };
  const csv = [HEAD, ...rows].map((r) => r.map(csvField).join(',')).join('\n') + '\n';
  return { md: toMarkdown(page), csv };
}
