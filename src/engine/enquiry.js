// Enquiries: a selection over one application's LIVE or NAU file, returned as pages of display
// cells. Pure over ctx.store / ctx.release; no locks, no side effects.
import { T24Error } from './errors.js';
import { displayDate, parseT24Date } from './dates.js';

export const PAGE_SIZE = 15;
// Operand code → label shown on the selection screen.
export const OPERATORS = Object.freeze({
  EQ: 'Equals',
  NE: 'Not equal to',
  GT: 'Greater than',
  GE: 'Greater than or equals',
  LT: 'Less than',
  LE: 'Less than or equals',
  LK: 'Like',
  RG: 'Between',
});

const ID_FIELD = Object.freeze({ name: '@ID', type: 'text' });
const NUM_RE = /^-?\d+(\.\d+)?$/;
const blank = (v) => v === undefined || v === null || String(v).trim() === '';

/** The AppDef for an application name: the plain application if defined, else any version of it. */
export function appDefOf(release, application) {
  const direct = release?.apps?.get(application);
  if (direct) return direct;
  for (const a of release?.apps?.values() ?? []) if (a.application === application) return a;
  return null;
}

/** The field definition behind an enquiry column or selection field (`@ID` is the record id). */
export function enquiryField(appDef, name) {
  return name === '@ID' ? ID_FIELD : appDef.fields.get(name) ?? null;
}

const valueOf = (id, rec, name) => (name === '@ID' ? id : rec[name]);
const flat = (v) => (Array.isArray(v) ? v.flat(Infinity) : [v]);

// ---------- cells ----------
function formatOne(fd, v) {
  if (fd.type === 'date') {
    const d = parseT24Date(v);
    return d ? displayDate(d) : v;
  }
  if (fd.name === 'INPUTTER' || fd.name === 'AUTHORISER') {
    const m = /^\d+_(.*)_BROWSERTC$/.exec(v);
    return m ? m[1] : v;
  }
  return v;
}

// Secret fields always render blank; multi-values are joined with " / ".
function cell(fd, v) {
  if (!fd || fd.secret) return '';
  return flat(v).filter((x) => !blank(x)).map((x) => formatOne(fd, String(x).trim())).join(' / ');
}

// ---------- criteria ----------
function normalise(fd, v) {
  const s = String(v ?? '').trim();
  if (fd.type === 'date') return parseT24Date(s) ?? s;
  return s;
}

// Numeric when both sides are numeric, else case-insensitive text order.
function compare(a, b) {
  if (NUM_RE.test(a) && NUM_RE.test(b)) return Number(a) - Number(b);
  const x = a.toUpperCase();
  const y = b.toUpperCase();
  return x < y ? -1 : x > y ? 1 : 0;
}

// `...` is the wildcard; a pattern without one matches anywhere in the value.
function likeRegex(pattern) {
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!pattern.includes('...')) return new RegExp(esc(pattern), 'i');
  return new RegExp(`^${pattern.split('...').map(esc).join('.*')}$`, 'is');
}

// One criterion → predicate (id, rec) → boolean. A multi-value field matches when any value does
// (NE: when no value equals).
function compile(appDef, { field, op, value }) {
  const name = String(field ?? '').trim().toUpperCase();
  const fd = enquiryField(appDef, name);
  if (!fd || fd.secret) throw new T24Error(`${name} INVALID FIELD`, name);
  const code = String(op ?? '').trim().toUpperCase();
  if (!Object.hasOwn(OPERATORS, code)) throw new T24Error(`${name} INVALID OPERAND`, name);
  const values = (id, rec) => {
    const vs = flat(valueOf(id, rec, name)).map((x) => normalise(fd, x));
    return vs.length ? vs : [''];
  };
  const want = normalise(fd, value);
  if (code === 'LK') {
    const re = likeRegex(String(value ?? '').trim());
    return (id, rec) => values(id, rec).some((v) => re.test(v));
  }
  if (code === 'RG') {
    const bounds = String(value ?? '').trim().split(/\s+/).filter(Boolean);
    if (bounds.length !== 2) throw new T24Error(`${name} INVALID RANGE`, name);
    const [lo, hi] = bounds.map((b) => normalise(fd, b));
    return (id, rec) => values(id, rec).some((v) => compare(v, lo) >= 0 && compare(v, hi) <= 0);
  }
  if (code === 'NE') return (id, rec) => values(id, rec).every((v) => compare(v, want) !== 0);
  const ok = { EQ: (c) => c === 0, GT: (c) => c > 0, GE: (c) => c >= 0, LT: (c) => c < 0, LE: (c) => c <= 0 }[code];
  return (id, rec) => values(id, rec).some((v) => ok(compare(v, want)));
}

/**
 * runEnquiry(ctx, enqDef, criteria, {page, pageSize}) → {total, rows: [{id, cells, status}], page, pageSize, pages}
 * enqDef.fixed criteria are always ANDed with the user's criteria. Rows come in id order; the page
 * is clamped to 1..pages. Throws T24Error for an unknown/secret field, operand or bad range, and
 * `<LABEL> INPUT MISSING` when a field listed in enqDef.mandatory has no criterion value.
 * enqDef.openBy {field, versions} adds `open` (APP,VERSION) to each row by that field's value.
 * An enquiry with enqDef.computeFn (YAML `compute:`) takes its rows from computeFn(ctx, criteria)
 * → {note?, columns?, rows} on a single page, after the mandatory check.
 */
export function runEnquiry(ctx, enqDef, criteria = [], { page = 1, pageSize = PAGE_SIZE } = {}) {
  const appDef = appDefOf(ctx.release, enqDef.application);
  if (!appDef) throw new T24Error('INVALID ENQUIRY');
  for (const name of enqDef.mandatory ?? []) {
    const given = criteria.some((c) => String(c.field ?? '').trim().toUpperCase() === name && !blank(c.value));
    if (!given) {
      const link = name === '@ID' ? 'ID' : (appDef.fields.get(name)?.label ?? name).toUpperCase();
      throw new T24Error(`${link} INPUT MISSING`, name);
    }
  }
  if (enqDef.computeFn) {
    const out = enqDef.computeFn(ctx, criteria);
    const rows = out.rows ?? [];
    const { note, columns } = out;
    return { total: rows.length, rows, page: 1, pageSize: Math.max(rows.length, 1), pages: 1, ...(note ? { note } : {}), ...(columns ? { columns } : {}) };
  }
  const tests = [...(enqDef.fixed ?? []), ...criteria].map((c) => compile(appDef, c));
  const matched = ctx.store.list(appDef.application, enqDef.file ?? 'LIVE')
    .filter(({ id, rec }) => tests.every((t) => t(id, rec)));
  const total = matched.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const p = Math.min(Math.max(1, Math.trunc(Number(page)) || 1), pages);
  const columns = enqDef.columns.map((c) => enquiryField(appDef, c.field));
  const rows = matched.slice((p - 1) * pageSize, p * pageSize).map(({ id, rec }) => ({
    id,
    cells: enqDef.columns.map((c, i) => cell(columns[i], valueOf(id, rec, c.field))),
    status: rec['RECORD.STATUS'] ?? null,
    ...(enqDef.openBy ? { open: enqDef.openBy.versions?.[String(rec[enqDef.openBy.field] ?? '').trim()] ?? enqDef.open ?? enqDef.application } : {}),
  }));
  return { total, rows, page: p, pageSize, pages };
}

/**
 * runSections(ctx, enqDef, ids) → [{section, result}] for enqDef.sections (e.g. CUSTOMER.POSITION's
 * accounts and deposits). Each section lists the records of section.application (section.file,
 * default LIVE) whose section.link field equals one of `ids`, all on one page. A section whose
 * application is not defined in the release yields an empty result, so it still renders.
 */
export function runSections(ctx, enqDef, ids) {
  return (enqDef.sections ?? []).map((s) => {
    const section = { ...s, file: s.file ?? 'LIVE', columns: s.columns ?? [], selection: [], drilldowns: s.drilldowns ?? [] };
    const rows = appDefOf(ctx.release, section.application)
      ? ids.flatMap((id) => runEnquiry(ctx, section, [{ field: section.link, op: 'EQ', value: id }], { pageSize: Number.MAX_SAFE_INTEGER }).rows)
      : [];
    return { section, result: { total: rows.length, rows, page: 1, pageSize: Math.max(rows.length, 1), pages: 1 } };
  });
}
