// Helpers shared by the three Murabaha steps (request, purchase, sale): lookups of the customer
// and product, the "authorised" and "referenced by" tests that make up the chain, the customer's
// settlement account and the message builders used by the checks.
import { makeMsg } from '../engine/validator.js';
import { decimalsOf } from './limit.js';

export { decimalsOf };

export const blank = (v) => v === undefined || v === null || String(v).trim() === '';
export const code = (v) => String(v ?? '').trim().toUpperCase();
export const values = (v) => (Array.isArray(v) ? v : [v]).filter((x) => !blank(x));

// The LIVE customer with this id, or null.
export const customerOf = (ctx, id) => (blank(id) ? null : ctx.store.get('CUSTOMER', 'LIVE', code(id)));

// The LIVE MURABAHA.PRODUCT of the record's PRODUCT, or null.
export const productOf = (ctx, rec) => (blank(rec.PRODUCT) ? null : ctx.store.get('MURABAHA.PRODUCT', 'LIVE', code(rec.PRODUCT)));

// Authorised means LIVE with no unauthorised version (no pending amendment) of the record.
export const isAuthorised = (store, app, id) => store.get(app, 'LIVE', id) !== null && store.get(app, 'NAU', id) === null;

// Ids of the records of `app`, LIVE and NAU, whose `field` equals `id`, except `exclude`.
export function referencedBy(store, app, field, id, { exclude } = {}) {
  const found = new Set();
  for (const file of ['LIVE', 'NAU']) {
    for (const { id: rid, rec } of store.list(app, file)) {
      if (code(rec[field]) === code(id) && rid !== exclude) found.add(rid);
    }
  }
  return [...found].sort();
}

// The customer's first live account in the currency, or null.
export function settlementAccount(ctx, customer, ccy) {
  if (blank(customer) || blank(ccy)) return null;
  return ctx.store.list('ACCOUNT', 'LIVE').find(({ rec: a }) => a.CUSTOMER === code(customer) && a.CURRENCY === code(ccy))?.id ?? null;
}

const fieldDef = (ctx, rule) => (rule.field ? ctx.appDef.fields.get(rule.field) : null);

// The message of a rule: its own error/override text (or `text`), as the engine's other hooks do.
export const fail = (ctx, rule, text = rule.error ?? rule.override) =>
  makeMsg(fieldDef(ctx, rule), text, { override: rule.override != null, senior: rule.senior });

// A message whose text follows the field's link label (LINK TEXT).
export function shortMsg(ctx, rule, text) {
  const fd = fieldDef(ctx, rule);
  return { field: fd.name, link: fd.linkLabel ?? fd.label.toUpperCase(), text };
}
