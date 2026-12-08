// LIMIT,CORP hooks: the customer from the typed id, the approval-date default, the committed and
// available amounts (LIVE arrangements on the limit), the limit rules (§4.3) and the utilisation
// refresh on authorise. Also exports the exact-decimal amount helpers, limitPosition and
// refreshUtilisation used by the lending activities.

import { T24Error } from '../engine/errors.js';
import { makeMsg } from '../engine/validator.js';
import { fieldRef } from '../engine/checks.js';
import { toUnits, fromUnits } from '../engine/decimal.js';

const blank = (v) => v === undefined || v === null || String(v).trim() === '';
const code = (v) => String(v ?? '').trim().toUpperCase();
const LIMIT_ID = /^(\d+)\.(\d{7})\.(\d{2})$/;
const TERM_LENDING = '0010000';

// The customer part of a well-formed limit id ('100100.0010000.01' → '100100'), else null.
export const limitCustomer = (id) => LIMIT_ID.exec(code(id))?.[1] ?? null;

// ---------- exact decimal amounts ----------
export { toUnits, fromUnits } from '../engine/decimal.js';

// The DECIMALS of a currency, or null when the currency is unknown.
export function decimalsOf(store, ccy) {
  const cur = blank(ccy) ? null : store.get('CURRENCY', 'LIVE', code(ccy));
  return cur ? Number(cur.DECIMALS) || 0 : null;
}

// Internal amount, total committed (COMMITMENT.AMOUNT of LIVE arrangements on the limit) and
// available (internal − committed), as plain strings at the limit currency decimals. `record`
// stands in for the LIVE limit (the limit on screen); null when there is no usable limit.
export function limitPosition(store, limitId, { record } = {}) {
  const lim = record ?? store.get('LIMIT', 'LIVE', code(limitId));
  const places = lim ? decimalsOf(store, lim['LIMIT.CURRENCY']) : null;
  const internal = places === null ? null : toUnits(lim['INTERNAL.AMOUNT'], places);
  if (internal === null) return null;
  let committed = 0n;
  for (const { rec } of store.list('AA.ARRANGEMENT', 'LIVE')) {
    if (rec['LIMIT.REFERENCE'] === code(limitId)) committed += toUnits(rec['COMMITMENT.AMOUNT'], places) ?? 0n;
  }
  const s = (n) => fromUnits(n, places);
  return { internal: s(internal), committed: s(committed), available: s(internal - committed) };
}

// Utilisation update of the LIVE limit: TOTAL.COMMITTED and AVAIL.AMT only, in place (no history,
// CURR.NO and audit fields unchanged). A pending NAU amendment is left alone.
export function refreshUtilisation(store, limitId) {
  const lim = store.get('LIMIT', 'LIVE', limitId);
  const pos = lim ? limitPosition(store, limitId) : null;
  if (pos) store.put('LIMIT', 'LIVE', limitId, { ...lim, 'TOTAL.COMMITTED': pos.committed, 'AVAIL.AMT': pos.available });
}

// a < b → negative, a = b → 0, a > b → positive; null unless both are plain numbers.
function compareAmounts(a, b) {
  const places = Math.max(...[a, b].map((v) => (String(v ?? '').split('.')[1] ?? '').length));
  const x = toUnits(a, places);
  const y = toUnits(b, places);
  return x === null || y === null ? null : Number(x - y > 0n) - Number(x < y);
}

// ---------- hooks ----------
function defaults(rec, ctx) {
  return blank(rec['APPROVAL.DATE']) ? { ...rec, 'APPROVAL.DATE': ctx.today } : rec;
}

function derive(rec, ctx) {
  const r = { ...rec };
  r['LIABILITY.NUMBER'] = limitCustomer(ctx.recordId) ?? '';
  const pos = ctx.recordId ? limitPosition(ctx.store, ctx.recordId, { record: r }) : null;
  r['TOTAL.COMMITTED'] = pos?.committed ?? '';
  r['AVAIL.AMT'] = pos?.available ?? '';
  return r;
}

const fieldDef = (ctx, rule) => ctx.appDef.fields.get(rule.field);
const fail = (ctx, rule) => makeMsg(fieldDef(ctx, rule), rule.error);
const shortMsg = (ctx, rule, text) => {
  const fd = fieldDef(ctx, rule);
  return { field: fd.name, link: fd.linkLabel ?? fd.label.toUpperCase(), text };
};
const below = (a, b) => { const c = compareAmounts(a, b); return c !== null && c < 0; };

const POSITIVE = 'MUST BE GREATER THAN ZERO';
const checks = {
  limitId: {
    run(rec, rule, ctx) {
      const m = LIMIT_ID.exec(String(ctx.recordId ?? ''));
      if (!m) return { text: 'INVALID LIMIT ID' };
      if (m[2] !== TERM_LENDING) return { text: 'LIMIT REFERENCE NOT ALLOWED' };
      return ctx.store.get('CUSTOMER', 'LIVE', m[1]) ? null : { text: `CUSTOMER ${m[1]} MISSING` };
    },
    describe: () => 'The id is <customer>.0010000.<serial 2 digits> for a live customer',
  },
  notAfter: {
    run(rec, rule, ctx) {
      const a = rec[rule.field];
      const b = rec[rule.than];
      return !blank(a) && !blank(b) && a > b ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must not be after ${fieldRef(appDef, rule.than)}`,
  },
  notAbove: {
    run(rec, rule, ctx) {
      return below(rec[rule.than], rec[rule.field]) ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must not exceed ${fieldRef(appDef, rule.than)}`,
  },
  positive: {
    text: POSITIVE,
    run(rec, rule, ctx) {
      return below('0', rec[rule.field]) ? null : shortMsg(ctx, rule, POSITIVE);
    },
    describe: () => 'Must be greater than zero',
  },
  coversCommitted: {
    run(rec, rule, ctx) {
      const pos = limitPosition(ctx.store, ctx.recordId, { record: rec });
      return pos && below(pos.internal, pos.committed) ? fail(ctx, rule) : null;
    },
    describe: () => 'The internal amount cannot be below the total committed on the limit',
  },
  currencyFixed: {
    run(rec, rule, ctx) {
      const live = ctx.recordId ? ctx.store.get('LIMIT', 'LIVE', code(ctx.recordId)) : null;
      if (!live || blank(rec[rule.field]) || code(rec[rule.field]) === live['LIMIT.CURRENCY']) return null;
      return below('0', limitPosition(ctx.store, ctx.recordId)?.committed) ? fail(ctx, rule) : null;
    },
    describe: () => 'The currency of a LIVE limit cannot change while loans are committed on it',
  },
};

// Called by authorise() inside its transaction: a limit amended below what is committed by now
// (loans authorised since the amendment was entered) is refused, which rolls the authorisation
// back; otherwise the figures entered with the amendment are refreshed.
function afterAuthorise(ctx, rec) {
  const pos = limitPosition(ctx.store, ctx.recordId);
  if (pos && below(pos.internal, pos.committed)) throw new T24Error('INTERNAL AMOUNT BELOW COMMITTED AMOUNT');
  refreshUtilisation(ctx.store, ctx.recordId);
}

export default { defaults, derive, checks, afterAuthorise };
