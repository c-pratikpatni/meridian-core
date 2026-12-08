// CUSTOMER,CORP hooks: sector defaults, the Sharia derivation and its enrichment, the mnemonic
// uniqueness check (F6 check-point), the duplicate-customer override and the self-relation check.
import { getCheck, TEXT, fieldRef } from '../engine/checks.js';

const blank = (v) => v === undefined || v === null || String(v).trim() === '';
const code = (v) => String(v ?? '').trim().toUpperCase();
const first = (v) => (Array.isArray(v) ? v[0] : v);
const values = (v) => (Array.isArray(v) ? v : [v]).filter((x) => !blank(x));

// Customer field ← SECTOR field holding its default (T24 CUSTOMER.DEFAULT behaviour).
const SECTOR_DEFAULTS = {
  INDUSTRY: 'DEFAULT.INDUSTRY',
  TARGET: 'DEFAULT.TARGET',
  NATIONALITY: 'DEFAULT.NATIONALITY',
  RESIDENCE: 'DEFAULT.RESIDENCE',
  'CUSTOMER.STATUS': 'DEFAULT.CUSTOMER.STATUS',
};

// SECTOR fills the classification fields that are still blank.
function defaults(rec, ctx) {
  const sector = blank(rec.SECTOR) ? null : ctx.store.get('SECTOR', 'LIVE', code(rec.SECTOR));
  if (!sector) return rec;
  const r = { ...rec };
  for (const [field, from] of Object.entries(SECTOR_DEFAULTS)) {
    if (blank(r[field]) && !blank(sector[from])) r[field] = sector[from];
  }
  return r;
}

const prohibitedIndustry = (rec, ctx) =>
  !blank(rec.INDUSTRY) && ctx.store.get('INDUSTRY', 'LIVE', code(rec.INDUSTRY))?.PROHIBITED === 'Y';

// A prohibited industry forces SHARIA.COMPLIANT to N; otherwise the user's value stands, default Y.
function derive(rec, ctx) {
  if (prohibitedIndustry(rec, ctx)) return { ...rec, 'SHARIA.COMPLIANT': 'N' };
  return blank(rec['SHARIA.COMPLIANT']) ? { ...rec, 'SHARIA.COMPLIANT': 'Y' } : rec;
}

// Render-time enrichment (never stored).
function enrich(rec) {
  return code(rec['SHARIA.COMPLIANT']) === 'N' ? { 'SHARIA.COMPLIANT': 'NOT SHARIA COMPLIANT' } : {};
}

const NOT_SELF = 'CANNOT RELATE TO ITSELF';
const unique = () => getCheck('unique');

const checks = {
  // The built-in unique check; the F6 check-point (planted bug) flips its case sensitivity.
  mnemonicUnique: {
    text: TEXT.unique,
    run(rec, rule, ctx) {
      const caseInsensitive = ctx.fault?.('F6') ? !rule.caseInsensitive : Boolean(rule.caseInsensitive);
      return unique().run(rec, { ...rule, caseInsensitive }, ctx);
    },
    describe: (rule) => unique().describe(rule),
  },
  // Override per other LIVE customer with a Legal ID in common, or the same first Short Name (any case).
  duplicate: {
    run(rec, rule, ctx) {
      const legalIds = values(rec['LEGAL.ID']).map(code);
      const name = code(first(rec['SHORT.NAME']));
      const found = [];
      for (const { id, rec: other } of ctx.store.list(ctx.appDef.application, 'LIVE')) {
        if (id === String(ctx.recordId)) continue;
        const sameId = values(other['LEGAL.ID']).some((x) => legalIds.includes(code(x)));
        const sameName = name !== '' && code(first(other['SHORT.NAME'])) === name;
        if (sameId || sameName) found.push({ text: `POSSIBLE DUPLICATE CUSTOMER ${id}` });
      }
      return found;
    },
    describe: () => 'Override POSSIBLE DUPLICATE CUSTOMER <id> when another live customer has the same Legal ID or the same Short Name (ignoring case)',
  },
  // A related customer cannot be the customer itself.
  notSelf: {
    text: NOT_SELF,
    run(rec, rule, ctx) {
      const v = rec[rule.field];
      if (blank(v) || code(v) !== code(ctx.recordId)) return null;
      const fd = ctx.appDef.fields.get(rule.field);
      return { field: rule.field, link: fd.linkLabel ?? fd.label.toUpperCase(), text: NOT_SELF };
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} cannot be the customer itself`,
  },
};

export default { defaults, derive, enrich, checks };
