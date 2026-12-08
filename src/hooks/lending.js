// AA.ARRANGEMENT.ACTIVITY hooks (lending activities), one module for both versions: each hook
// runs the logic of the version on screen (ctx.appDef) or of the activity (rec.ACTIVITY).
// LENDING.NEW: T24 term input, business-date and product defaults, settlement accounts and limit,
// the maturity, day basis and limit available, the product and limit checks (§4.4), the
// arrangement id on commit and the LIVE AA.ARRANGEMENT on authorise. LENDING.DISBURSE (§4.6) is in
// lending-disburse.js.
import { addMonths, applyTenor, isHoliday, parseT24Date } from '../engine/dates.js';
import { T24Error } from '../engine/errors.js';
import { allocateId } from '../engine/ids.js';
import { makeMsg } from '../engine/validator.js';
import disburse, { DISBURSE } from './lending-disburse.js';
import { decimalsOf, fromUnits, limitCustomer, limitPosition, refreshUtilisation, toUnits } from './limit.js';

export { undrawn } from './lending-disburse.js';
export { schedule } from './lending-schedule.js';

const ARR = 'AA.ARRANGEMENT';
const NEW = 'LENDING-NEW-ARRANGEMENT';
const isDisburse = (ctx) => ctx.appDef?.versionField?.value === DISBURSE;
const PERIOD_MONTHS = { M: 1, Q: 3, H: 6 };
const BULLET_FREQUENCIES = ['M', 'Q'];

const blank = (v) => v === undefined || v === null || String(v).trim() === '';
const code = (v) => String(v ?? '').trim().toUpperCase();
const asDate = (v) => (blank(v) ? null : parseT24Date(v));
const values = (v) => (Array.isArray(v) ? v : [v]).filter((x) => !blank(x));

const product = (rec, ctx) => (blank(rec.PRODUCT) ? null : ctx.store.get('LENDING.PRODUCT', 'LIVE', code(rec.PRODUCT)));
const currency = (rec, ctx) => (blank(rec.CURRENCY) ? null : ctx.store.get('CURRENCY', 'LIVE', code(rec.CURRENCY)));
const liveLimit = (rec, ctx) => (blank(rec['LIMIT.REFERENCE']) ? null : ctx.store.get('LIMIT', 'LIVE', code(rec['LIMIT.REFERENCE'])));

// A T24 term: nD, nM or nY with n ≥ 1 → { n, unit }, else null.
function termOf(v) {
  const m = /^(\d+)([DMY])$/.exec(code(v));
  return m && Number(m[1]) > 0 ? { n: Number(m[1]), unit: m[2] } : null;
}

// Effective date + term (years as 12 months), or null.
function maturityOf(rec) {
  const t = termOf(rec.TERM);
  const start = asDate(rec['EFFECTIVE.DATE']);
  if (!t || !start) return null;
  return t.unit === 'Y' ? addMonths(start, 12 * t.n) : applyTenor(`${t.n}${t.unit}`, start);
}

// The customer's live account in the loan currency, if any.
function settlementAccount(rec, ctx) {
  const customer = code(rec.CUSTOMER);
  const ccy = code(rec.CURRENCY);
  if (!customer || !ccy) return null;
  return ctx.store.list('ACCOUNT', 'LIVE').find(({ rec: a }) => a.CUSTOMER === customer && a.CURRENCY === ccy)?.id ?? null;
}

// The limit when it is LIVE, the customer's, in the loan currency and not expired; else null.
function usableLimit(rec, ctx) {
  const lim = liveLimit(rec, ctx);
  if (!lim || limitCustomer(rec['LIMIT.REFERENCE']) !== code(rec.CUSTOMER)) return null;
  if (lim['LIMIT.CURRENCY'] !== code(rec.CURRENCY) || lim['EXPIRY.DATE'] <= ctx.today) return null;
  return lim;
}

// Upper case and trimmed term (" 36m " → "36M").
function normalise(rec, ctx) {
  return isDisburse(ctx) || blank(rec.TERM) ? rec : { ...rec, TERM: code(rec.TERM) };
}

// Activity from the version; effective date the business date; payment type the product's first;
// first payment one period after the effective date (again when the effective date or frequency
// fired the refresh); the limit the customer's only live limit in the loan currency.
function defaults(rec, ctx) {
  if (isDisburse(ctx)) return disburse.defaults(rec, ctx);
  const r = { ...rec, ACTIVITY: ctx.appDef.versionField?.value ?? rec.ACTIVITY };
  if (blank(r['EFFECTIVE.DATE'])) r['EFFECTIVE.DATE'] = ctx.today;
  const p = product(r, ctx);
  if (p && blank(r['PAYMENT.TYPE'])) r['PAYMENT.TYPE'] = values(p['PAYMENT.TYPES'])[0] ?? '';
  const start = asDate(r['EFFECTIVE.DATE']);
  const months = PERIOD_MONTHS[code(r['PAYMENT.FREQ'])];
  if (start && months && (blank(r['FIRST.PAYMENT.DATE']) || ['EFFECTIVE.DATE', 'PAYMENT.FREQ'].includes(ctx.changedField))) {
    r['FIRST.PAYMENT.DATE'] = addMonths(start, months);
  }
  const customer = code(r.CUSTOMER);
  const ccy = code(r.CURRENCY);
  if (blank(r['LIMIT.REFERENCE']) && customer && ccy) {
    const own = ctx.store.list('LIMIT', 'LIVE').filter(({ id, rec: l }) => limitCustomer(id) === customer && l['LIMIT.CURRENCY'] === ccy);
    if (own.length === 1) r['LIMIT.REFERENCE'] = own[0].id;
  }
  return r;
}

// Arrangement NEW until commit allocates it; maturity; day basis from the currency; settlement
// accounts (kept when already the customer's in the loan currency); the available amount of the
// limit when it is the customer's and in the loan currency.
function derive(rec, ctx) {
  if (isDisburse(ctx)) return disburse.derive(rec, ctx);
  const r = { ...rec };
  if (blank(r.ARRANGEMENT)) r.ARRANGEMENT = 'NEW';
  r['MATURITY.DATE'] = maturityOf(r) ?? '';
  const basis = currency(r, ctx)?.['DAY.BASIS'];
  r['DAY.BASIS'] = blank(basis) ? '' : `A/${basis}`;
  const acct = settlementAccount(r, ctx);
  if (acct) {
    for (const f of ['PAYOUT.ACCOUNT', 'PAYIN.ACCOUNT']) {
      const cur = blank(r[f]) ? null : ctx.store.get('ACCOUNT', 'LIVE', code(r[f]));
      if (!(cur && cur.CUSTOMER === code(r.CUSTOMER) && cur.CURRENCY === code(r.CURRENCY))) r[f] = acct;
    }
  }
  const lim = liveLimit(r, ctx);
  const ownLimit = lim && limitCustomer(r['LIMIT.REFERENCE']) === code(r.CUSTOMER) && lim['LIMIT.CURRENCY'] === code(r.CURRENCY);
  r['LIMIT.AVAIL'] = ownLimit ? limitPosition(ctx.store, r['LIMIT.REFERENCE'])?.available ?? '' : '';
  return r;
}

// ---------- checks ----------
const fieldDef = (ctx, rule) => (rule.field ? ctx.appDef.fields.get(rule.field) : null);
const fail = (ctx, rule, text = rule.error ?? rule.override) =>
  makeMsg(fieldDef(ctx, rule), text, { override: rule.override != null, senior: rule.senior });
const when = (cond, ctx, rule, text) => (cond ? fail(ctx, rule, text) : null);

// The checks of both versions; each YAML names only its own.
const checks = {
  ...disburse.checks,
  currencyAllowed: {
    run(rec, rule, ctx) {
      const p = product(rec, ctx);
      return when(p && !blank(rec.CURRENCY) && !values(p.CURRENCIES).map(code).includes(code(rec.CURRENCY)), ctx, rule);
    },
    describe: () => "The currency must be one of the product's currencies",
  },
  minimum: {
    run(rec, rule, ctx) {
      const p = product(rec, ctx);
      const places = decimalsOf(ctx.store, rec.CURRENCY);
      if (!p || places === null) return null;
      const amt = toUnits(rec.AMOUNT, places);
      const min = toUnits(p['MIN.AMOUNT'], places);
      return when(amt !== null && min !== null && amt < min, ctx, rule);
    },
    describe: () => "The amount must be at least the product's minimum amount",
  },
  validTerm: {
    run: (rec, rule, ctx) => when(!blank(rec.TERM) && !termOf(rec.TERM), ctx, rule),
    describe: () => 'A T24 term: nD, nM or nY (e.g. 36M, 5Y, 180D)',
  },
  maxTerm: {
    run(rec, rule, ctx) {
      const p = product(rec, ctx);
      const end = maturityOf(rec);
      if (!p || !end || blank(p['MAX.TERM.MONTHS'])) return null;
      return when(end > addMonths(asDate(rec['EFFECTIVE.DATE']), Number(p['MAX.TERM.MONTHS'])), ctx, rule);
    },
    describe: () => "The maturity must be within the product's maximum term (months from the effective date)",
  },
  holiday: {
    run(rec, rule, ctx) {
      const end = maturityOf(rec);
      const holidays = new Set(ctx.store.list('HOLIDAY', 'LIVE').map((h) => h.id));
      return when(end && isHoliday(end, holidays), ctx, rule);
    },
    describe: () => 'Override when the maturity falls on a weekend (Friday, Saturday) or a HOLIDAY',
  },
  rateBand: {
    run(rec, rule, ctx) {
      const p = product(rec, ctx);
      const rate = Number(rec['FIXED.RATE']);
      if (!p || blank(rec['FIXED.RATE']) || Number.isNaN(rate)) return null;
      return when(rate < Number(p['RATE.MIN']) || rate > Number(p['RATE.MAX']), ctx, rule);
    },
    describe: () => "Senior override when the rate is outside the product's band",
  },
  paymentType: {
    run(rec, rule, ctx) {
      const p = product(rec, ctx);
      return when(p && !values(p['PAYMENT.TYPES']).includes(code(rec['PAYMENT.TYPE'])), ctx, rule);
    },
    describe: () => "The payment type must be one of the product's payment types",
  },
  bulletFrequency: {
    run: (rec, rule, ctx) => when(code(rec['PAYMENT.TYPE']) === 'BULLET' && !BULLET_FREQUENCIES.includes(code(rec['PAYMENT.FREQ'])), ctx, rule),
    describe: () => 'A BULLET loan pays its interest monthly or quarterly',
  },
  notAfterMaturity: {
    run(rec, rule, ctx) {
      const end = maturityOf(rec);
      const first = asDate(rec['FIRST.PAYMENT.DATE']);
      return when(end && first && first > end, ctx, rule);
    },
    describe: () => 'The first payment date cannot be after the maturity date',
  },
  limitCustomer: {
    run(rec, rule, ctx) {
      return when(liveLimit(rec, ctx) && !blank(rec.CUSTOMER) && limitCustomer(rec['LIMIT.REFERENCE']) !== code(rec.CUSTOMER), ctx, rule);
    },
    describe: () => "The limit must be the customer's",
  },
  limitCurrency: {
    run(rec, rule, ctx) {
      const lim = liveLimit(rec, ctx);
      return when(lim && !blank(rec.CURRENCY) && lim['LIMIT.CURRENCY'] !== code(rec.CURRENCY), ctx, rule);
    },
    describe: () => 'The limit must be in the loan currency',
  },
  limitExpired: {
    run(rec, rule, ctx) {
      const lim = liveLimit(rec, ctx);
      return when(lim && lim['EXPIRY.DATE'] <= ctx.today, ctx, rule);
    },
    describe: () => 'The limit must not have expired (expiry after the business date)',
  },
  limitExcess: {
    run(rec, rule, ctx) {
      if (!usableLimit(rec, ctx)) return null;
      const id = code(rec['LIMIT.REFERENCE']);
      const places = decimalsOf(ctx.store, rec.CURRENCY);
      const pos = limitPosition(ctx.store, id);
      const amt = toUnits(rec.AMOUNT, places);
      if (!pos || amt === null) return null;
      const excess = amt - toUnits(pos.available, places);
      return when(excess > 0n, ctx, rule, `LIMIT ${id} EXCEEDED BY ${code(rec.CURRENCY)} ${fromUnits(excess, places, { group: true })}`);
    },
    describe: () => 'Senior override when the amount is above the available amount of the limit',
  },
  limitMaturity: {
    run(rec, rule, ctx) {
      const lim = usableLimit(rec, ctx);
      const end = maturityOf(rec);
      return when(lim && end && end > lim['EXPIRY.DATE'], ctx, rule);
    },
    describe: () => 'Override when the loan matures after the limit expires',
  },
  settlementAccount: {
    run(rec, rule, ctx) {
      if (blank(rec.CUSTOMER) || blank(rec.CURRENCY) || settlementAccount(rec, ctx)) return null;
      return { text: `NO SETTLEMENT ACCOUNT FOR CUSTOMER IN ${code(rec.CURRENCY)}` };
    },
    describe: () => 'The customer needs a live account in the loan currency',
  },
};

// Commit of a new loan: the arrangement id replaces NEW (an id already allocated is kept).
function onCommit(ctx, rec) {
  if (rec.ACTIVITY !== NEW || (!blank(rec.ARRANGEMENT) && code(rec.ARRANGEMENT) !== 'NEW')) return rec;
  return { ...rec, ARRANGEMENT: allocateId(ctx.store, ctx.release.apps.get(ARR), ctx.today) };
}

const TERMS = ['CUSTOMER', 'PRODUCT', 'CURRENCY', 'EFFECTIVE.DATE', 'TERM', 'MATURITY.DATE', 'FIXED.RATE', 'DAY.BASIS',
  'PAYMENT.TYPE', 'PAYMENT.FREQ', 'FIRST.PAYMENT.DATE', 'LIMIT.REFERENCE', 'PAYOUT.ACCOUNT', 'PAYIN.ACCOUNT'];

// The LIVE arrangement of an authorised new loan: its terms, nothing disbursed, status AUTH,
// with the activity's audit trail. An arrangement that already exists is never overwritten.
function createArrangement(ctx, rec) {
  if (ctx.store.get(ARR, 'LIVE', rec.ARRANGEMENT)) throw new T24Error(`ARRANGEMENT ${rec.ARRANGEMENT} ALREADY EXISTS`); // rolls the authorisation back
  const places = decimalsOf(ctx.store, rec.CURRENCY) ?? 0;
  const commitment = fromUnits(toUnits(rec.AMOUNT, places) ?? 0n, places);
  const arrangement = {
    ...Object.fromEntries(TERMS.map((f) => [f, rec[f] ?? ''])),
    'COMMITMENT.AMOUNT': commitment,
    'TOTAL.DISBURSED': fromUnits(0n, places),
    UNDRAWN: commitment,
    'ARR.STATUS': 'AUTH',
    'ORIG.ACTIVITY': ctx.recordId,
    'CURR.NO': '1',
  };
  for (const f of ['INPUTTER', 'AUTHORISER', 'DATE.TIME', 'CO.CODE', 'DEPT.CODE']) arrangement[f] = rec[f];
  ctx.store.put(ARR, 'LIVE', rec.ARRANGEMENT, arrangement);
  refreshUtilisation(ctx.store, code(rec['LIMIT.REFERENCE']));
}

// Called by authorise() inside its transaction, for each authorised activity.
function afterAuthorise(ctx, rec) {
  if (rec.ACTIVITY === NEW) createArrangement(ctx, rec);
  else if (rec.ACTIVITY === DISBURSE) disburse.afterAuthorise(ctx, rec);
}

export default { normalise, defaults, derive, checks, onCommit, afterAuthorise };
