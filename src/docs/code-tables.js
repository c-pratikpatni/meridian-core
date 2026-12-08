// The code-tables page: seeded reference records of the configured applications.
import { appDefOf } from '../engine/enquiry.js';

const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const show = (v) => (Array.isArray(v) ? v.join(', ') : v ?? '');

export function codeTablesPage(release, seed, config) {
  const tables = Array.isArray(config) ? config : config?.tables ?? [];
  const blocks = [];
  const errors = [];
  for (const t of tables) {
    const appDef = appDefOf(release, t.application);
    if (!appDef) {
      errors.push(`code-tables.yaml: unknown application ${t.application}`);
      continue;
    }
    const fields = [...appDef.fields.values()].filter((f) => !f.secret && f.tab !== 'Audit');
    const rows = [...(seed.records.get(t.application) ?? [])].sort(byId).map((r) => [String(r.id), ...fields.map((f) => String(show(r[f.name])))]);
    blocks.push({ h: 2, text: t.title ?? appDef.title }, { table: { head: ['ID', ...fields.map((f) => f.label)], rows } });
  }
  return { page: { path: 'code-tables.md', title: 'Code tables', blocks }, errors };
}
