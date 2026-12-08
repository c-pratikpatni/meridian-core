// MM.MONEY.MARKET,WAKALA hooks: tenor input, business-date defaults, the product derivations
// (category, profit, settlement accounts), the product checks (R27 adds the treasury approval) and
// the side panel of the customer's existing deposits. Fault check-points: F1 (minimum), F4 (profit
// day basis), F5 (holiday override); F2 lives in the built-in notBeforeToday check.
import { applyTenor, addMonths, daysBetween, displayDate, isHoliday, parseT24Date } from '../engine/dates.js';
import { makeMsg } from '../engine/validator.js';
import { fieldRef } from '../engine/checks.js';
import { divHalfUp, fromUnits, parseDecimal } from '../engine/decimal.js';

const APP = 'MM.MONEY.MARKET';
const blank = (v) => v === undefined || v === null || String(v).trim() === '';
const code = (v) => String(v ?? '').trim().toUpperCase();
const amount = (v) => String(v ?? '').trim().replace(/,/g, '');
const DECIMAL = /^\d+(\.\d+)?$/;
const asDate = (v) => (blank(v) ? null : parseT24Date(v));
const values = (v) => (Array.isArray(v) ? v : [v]).filter((x) => !blank(x));

const product = (rec, ctx) => (blank(rec['PRODUCT.TYPE']) ? null : ctx.store.get('WAKALA.PRODUCT', 'LIVE', code(rec['PRODUCT.TYPE'])));
const currency = (rec, ctx) => (blank(rec.CURRENCY) ? null : ctx.store.get('CURRENCY', 'LIVE', code(rec.CURRENCY)));
const startOf = (rec, ctx) => asDate(rec['VALUE.DATE']) ?? ctx.today;

// The customer's live account in the deal currency, if any.
function settlementAccount(rec, ctx) {
  const customer = code(rec['CUSTOMER.ID']);
  const ccy = code(rec.CURRENCY);
  if (!customer || !ccy) return null;
  return ctx.store.list('ACCOUNT', 'LIVE').find(({ rec: a }) => a.CUSTOMER === customer && a.CURRENCY === ccy)?.id ?? null;
}

// A maturity typed as a tenor (3M, 90D) becomes the date that far from the start date.
function normalise(rec, ctx) {
  const maturity = applyTenor(rec['MATURITY.DATE'], startOf(rec, ctx));
  return maturity ? { ...rec, 'MATURITY.DATE': maturity } : rec;
}

// Deal and start dates default to the business date; the profit basis to the currency's day basis
// when blank, and again whenever the refresh was fired by a change of CURRENCY (ctx.changedField).
function defaults(rec, ctx) {
  const r = { ...rec };
  if (blank(r['DEAL.DATE'])) r['DEAL.DATE'] = ctx.today;
  if (blank(r['VALUE.DATE'])) r['VALUE.DATE'] = ctx.today;
  const ccy = currency(r, ctx);
  if (ccy && (blank(r['INTEREST.BASIS']) || ctx.changedField === 'CURRENCY')) {
    r['INTEREST.BASIS'] = String(ccy['DAY.BASIS']) === '360' ? 'B' : 'A';
  }
  return r;
}

// round_half_up(PRINCIPAL × RATE/100 × days / basisDays) at the currency decimals, as a string;
// rate type 9 earns 0. Blank while any input is missing or not a plain positive number.
function profit(rec, ctx) {
  const ccy = currency(rec, ctx);
  if (!ccy) return '';
  const places = Number(ccy.DECIMALS) || 0;
  const zero = (0).toFixed(places);
  if (code(rec['INT.RATE.TYPE']) === '9') return zero;
  const p = amount(rec.PRINCIPAL);
  const rate = String(rec['INTEREST.RATE'] ?? '').trim();
  const start = asDate(rec['VALUE.DATE']);
  const end = asDate(rec['MATURITY.DATE']);
  if (!DECIMAL.test(p) || !DECIMAL.test(rate) || !start || !end || end <= start) return '';
  // F4 check-point (planted bug): a 365-day year whatever the profit basis.
  const basisDays = ctx.fault?.('F4') ? 365 : code(rec['INTEREST.BASIS']) === 'B' ? 360 : 365;
  const P = parseDecimal(p);
  const R = parseDecimal(rate);
  const num = P.n * R.n * BigInt(daysBetween(start, end)) * 10n ** BigInt(places);
  const den = 10n ** BigInt(P.scale + R.scale) * 100n * BigInt(basisDays);
  return fromUnits(divHalfUp(num, den), places);
}

// Category from the product, the profit period and amount, and the settlement accounts: each is
// filled with the customer's account in the deal currency unless it already holds one of them.
function derive(rec, ctx) {
  const r = { ...rec };
  r.CATEGORY = product(r, ctx)?.CATEGORY ?? '';
  r['INT.PERIOD.START'] = asDate(r['VALUE.DATE']) ?? '';
  r['INT.PERIOD.END'] = asDate(r['MATURITY.DATE']) ?? '';
  r['TOTAL.INTEREST.AMT'] = profit(r, ctx);
  const acct = settlementAccount(r, ctx);
  if (acct) {
    const customer = code(r['CUSTOMER.ID']);
    const ccy = code(r.CURRENCY);
    for (const f of ['DRAWDOWN.ACCOUNT', 'PRIN.LIQ.ACCT', 'INT.LIQ.ACCT']) {
      const cur = blank(r[f]) ? null : ctx.store.get('ACCOUNT', 'LIVE', code(r[f]));
      if (!(cur && cur.CUSTOMER === customer && cur.CURRENCY === ccy)) r[f] = acct;
    }
  }
  return r;
}

// ---------- checks ----------
const fieldDef = (ctx, rule) => (rule.field ? ctx.appDef.fields.get(rule.field) : null);
const fail = (ctx, rule, text = rule.error ?? rule.override) =>
  makeMsg(fieldDef(ctx, rule), text, { override: rule.override != null, senior: rule.senior });
const shortMsg = (ctx, rule, text) => {
  const fd = fieldDef(ctx, rule);
  return { field: fd.name, link: fd.linkLabel ?? fd.label.toUpperCase(), text };
};
// a > b for two parsed decimals ({n, scale}), exactly.
const greater = (a, b) => {
  const scale = Math.max(a.scale, b.scale);
  return a.n * 10n ** BigInt(scale - a.scale) > b.n * 10n ** BigInt(scale - b.scale);
};
const groupDigits = (v) => v.replace(/^(\d+)/, (i) => i.replace(/\B(?=(\d{3})+$)/g, ','));
const rateTypeIn = (rec, rule) => (rule.types ?? []).map(String).includes(code(rec['INT.RATE.TYPE']));

const checks = {
  shariaCustomer: {
    run(rec, rule, ctx) {
      const c = blank(rec['CUSTOMER.ID']) ? null : ctx.store.get('CUSTOMER', 'LIVE', code(rec['CUSTOMER.ID']));
      return c && code(c['SHARIA.COMPLIANT']) === 'N' ? fail(ctx, rule) : null;
    },
    describe: () => 'The customer must be Sharia compliant',
  },
  currencyAllowed: {
    run(rec, rule, ctx) {
      const p = product(rec, ctx);
      if (!p || blank(rec.CURRENCY)) return null;
      return values(p.CURRENCIES).map(code).includes(code(rec.CURRENCY)) ? null : fail(ctx, rule);
    },
    describe: () => "The currency must be one of the product's currencies",
  },
  minimum: {
    run(rec, rule, ctx) {
      const p = product(rec, ctx);
      const v = Number(amount(rec.PRINCIPAL));
      if (!p || blank(rec.PRINCIPAL) || Number.isNaN(v)) return null;
      const min = Number(p['MIN.AMOUNT']);
      // F1 check-point (planted bug): the minimum itself is rejected.
      const ok = ctx.fault?.('F1') ? v > min : v >= min;
      return ok ? null : fail(ctx, rule);
    },
    describe: () => "The principal must be at least the product's minimum amount",
  },
  // A principal strictly above rule.value, in the deal currency, compared exactly.
  treasuryApproval: {
    text: (rule) => rule.override,
    run(rec, rule, ctx) {
      const p = amount(rec.PRINCIPAL);
      const limit = String(rule.value ?? '').trim();
      if (!DECIMAL.test(p) || !DECIMAL.test(limit)) return null;
      return greater(parseDecimal(p), parseDecimal(limit)) ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) =>
      `Senior override when ${fieldRef(appDef, rule.field ?? 'PRINCIPAL')} is above ${groupDigits(String(rule.value))} in the deal currency`,
  },
  maxTenor: {
    run(rec, rule, ctx) {
      const p = product(rec, ctx);
      const end = asDate(rec['MATURITY.DATE']);
      if (!p || !end || blank(p['MAX.TENOR.MONTHS'])) return null;
      return end > addMonths(startOf(rec, ctx), Number(p['MAX.TENOR.MONTHS'])) ? fail(ctx, rule) : null;
    },
    describe: () => "The maturity must be within the product's maximum tenor (months from the start date)",
  },
  holiday: {
    run(rec, rule, ctx) {
      const end = asDate(rec['MATURITY.DATE']);
      // F5 check-point (planted bug): the override is never raised.
      if (!end || ctx.fault?.('F5')) return null;
      const holidays = new Set(ctx.store.list('HOLIDAY', 'LIVE').map((h) => h.id));
      return isHoliday(end, holidays) ? fail(ctx, rule) : null;
    },
    describe: () => 'Override when the maturity falls on a weekend (Friday, Saturday) or a HOLIDAY',
  },
  requiredForRateType: {
    text: 'INPUT MISSING',
    run(rec, rule, ctx) {
      return rateTypeIn(rec, rule) && blank(rec[rule.field]) ? shortMsg(ctx, rule, 'INPUT MISSING') : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} is mandatory for profit rate type ${(rule.types ?? []).join('/')}`,
  },
  blankForRateType: {
    text: 'INPUT NOT ALLOWED',
    run(rec, rule, ctx) {
      return rateTypeIn(rec, rule) && !blank(rec[rule.field]) ? shortMsg(ctx, rule, 'INPUT NOT ALLOWED') : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must be blank for profit rate type ${(rule.types ?? []).join('/')}`,
  },
  rateOrKey: {
    run(rec, rule, ctx) {
      return !blank(rec['INTEREST.RATE']) && !blank(rec['INTEREST.KEY']) ? fail(ctx, rule) : null;
    },
    describe: () => 'Only one of Profit Rate (Fixed) and Profit Key may be entered',
  },
  rateBand: {
    run(rec, rule, ctx) {
      const p = product(rec, ctx);
      const rate = Number(rec['INTEREST.RATE']);
      if (!p || blank(rec['INTEREST.RATE']) || Number.isNaN(rate)) return null;
      return rate < Number(p['RATE.MIN']) || rate > Number(p['RATE.MAX']) ? fail(ctx, rule) : null;
    },
    describe: () => "Senior override when the profit rate is outside the product's band",
  },
  settlementAccount: {
    run(rec, rule, ctx) {
      if (blank(rec['CUSTOMER.ID']) || blank(rec.CURRENCY) || settlementAccount(rec, ctx)) return null;
      return { text: `NO SETTLEMENT ACCOUNT FOR CUSTOMER IN ${code(rec.CURRENCY)}` };
    },
    describe: () => 'The customer needs a live account in the deal currency',
  },
  always: {
    run: (rec, rule, ctx) => fail(ctx, rule),
    describe: () => 'Override raised on every commit',
  },
};

// The customer's live and unauthorised deposits (not the deal on screen). An unauthorised
// version replaces the live one.
function sidePanel(rec, ctx) {
  const customerId = code(rec['CUSTOMER.ID']);
  const customer = customerId ? ctx.store.get('CUSTOMER', 'LIVE', customerId) : null;
  if (!customer) return null;
  const deals = new Map();
  for (const file of ['LIVE', 'NAU']) {
    for (const { id, rec: d } of ctx.store.list(APP, file)) {
      if (id !== ctx.recordId && d['CUSTOMER.ID'] === customerId) deals.set(id, d);
    }
  }
  const shortName = [customer['SHORT.NAME']].flat()[0] ?? '';
  return {
    title: `Existing Wakala Deposits — ${shortName}`,
    columns: ['Reference', 'Currency', 'Principal', 'Maturity', 'Status'],
    rows: [...deals].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, d]) => {
      const maturity = asDate(d['MATURITY.DATE']);
      return [id, d.CURRENCY, d.PRINCIPAL, maturity ? displayDate(maturity) : '', d['RECORD.STATUS'] || 'LIVE'];
    }),
  };
}

export default { normalise, defaults, derive, checks, sidePanel };
