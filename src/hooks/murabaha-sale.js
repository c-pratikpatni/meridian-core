// IS.MURABAHA.SALE,MURABAHA hooks: the values carried over from the asset purchase, the sale
// defaults and terms (profit, sale price, instalments), the possession, date, tenor, rate and
// charity checks, the finance reference on commit and, on authorisation, the LIVE ISLAMIC.FINANCE
// with the purchase moved to SOLD and the request to FINANCED.
import { T24Error } from '../engine/errors.js';
import { fieldRef } from '../engine/checks.js';
import { addMonths, parseT24Date } from '../engine/dates.js';
import { fromUnits, toUnits } from '../engine/decimal.js';
import { allocateId } from '../engine/ids.js';
import { systemUpdate } from '../engine/lifecycle.js';
import { blank, code, decimalsOf, fail, isAuthorised, productOf, referencedBy, settlementAccount, shortMsg } from './murabaha-common.js';
import request from './murabaha-request.js';
import { murabahaTerms } from './murabaha-schedule.js';

const PURCHASE = 'IS.ASSET.PURCHASE';
const REQUEST = 'IS.ASSET.REQUEST';
const FINANCE = 'ISLAMIC.FINANCE';
const PERIOD_MONTHS = { M: 1, Q: 3 };
const plain = (v) => String(v ?? '').trim().replace(/,/g, '');
const purchaseId = (rec) => code(rec['ASSET.PURCHASE']);

// The purchase the sale names: its LIVE record, else the unauthorised one (so that the screen is
// filled in and only the possession check speaks); null when unknown.
function purchaseOf(ctx, rec) {
  const id = purchaseId(rec);
  if (!id) return null;
  return ctx.store.get(PURCHASE, 'LIVE', id) ?? ctx.store.get(PURCHASE, 'NAU', id);
}
// The request behind a purchase, LIVE else unauthorised; null when unknown.
function requestOf(ctx, purchase) {
  const id = code(purchase?.['ASSET.REQUEST']);
  if (!id) return null;
  return ctx.store.get(REQUEST, 'LIVE', id) ?? ctx.store.get(REQUEST, 'NAU', id);
}
const productOfSale = (ctx, rec) => productOf(ctx, { PRODUCT: requestOf(ctx, purchaseOf(ctx, rec))?.PRODUCT });

// An amount at the currency decimals ('0' → '0.000'); blank when it is not a plain number.
function atDecimals(v, places) {
  if (places === null) return '';
  const units = toUnits(blank(v) ? '0' : plain(v), places);
  return units === null ? '' : fromUnits(units, places);
}

// The sale date is the business date; the tenor the request's (again when the purchase was
// changed); the first repayment one period after the sale date when blank and again when the sale
// date or the frequency fired the refresh; the settlement account the customer's account in the
// currency (kept when already one of them).
function defaults(rec, ctx) {
  const r = { ...rec };
  const purchase = purchaseOf(ctx, r);
  const req = requestOf(ctx, purchase);
  if (blank(r['SALE.DATE'])) r['SALE.DATE'] = ctx.today;
  if (req && (blank(r.TENOR) || ctx.changedField === 'ASSET.PURCHASE')) r.TENOR = req['REQUESTED.TENOR'] ?? '';
  const start = blank(r['SALE.DATE']) ? null : parseT24Date(r['SALE.DATE']);
  const months = PERIOD_MONTHS[code(r['REPAYMENT.FREQ'])];
  if (start && months && (blank(r['FIRST.REPAY.DATE']) || ['SALE.DATE', 'REPAYMENT.FREQ'].includes(ctx.changedField))) {
    r['FIRST.REPAY.DATE'] = addMonths(start, months);
  }
  const customer = code(purchase?.CUSTOMER);
  const ccy = code(purchase?.CURRENCY);
  const acct = settlementAccount(ctx, customer, ccy);
  if (acct) {
    const cur = blank(r['SETTLEMENT.ACCOUNT']) ? null : ctx.store.get('ACCOUNT', 'LIVE', code(r['SETTLEMENT.ACCOUNT']));
    if (!(cur && cur.CUSTOMER === customer && cur.CURRENCY === ccy)) r['SETTLEMENT.ACCOUNT'] = acct;
  }
  return r;
}

// The purchase's customer, currency, cost, down payment and possession date; the financed amount
// (cost less down payment) and the terms of §6 at the currency decimals, blank while incomplete;
// FINANCE.REF NEW until commit allocates it.
function derive(rec, ctx) {
  const purchase = purchaseOf(ctx, rec);
  const r = {
    ...rec,
    CUSTOMER: purchase?.CUSTOMER ?? '',
    CURRENCY: purchase?.CURRENCY ?? '',
    'POSSESSION.DATE': purchase?.['POSSESSION.DATE'] ?? '',
  };
  const places = purchase ? decimalsOf(ctx.store, r.CURRENCY) : null;
  r['COST.PRICE'] = purchase && !blank(purchase['COST.PRICE']) ? atDecimals(purchase['COST.PRICE'], places) : '';
  r['DOWN.PAYMENT'] = purchase ? atDecimals(purchase['DOWN.PAYMENT'], places) : '';
  const financed = r['COST.PRICE'] === '' || r['DOWN.PAYMENT'] === ''
    ? '' : fromUnits(toUnits(r['COST.PRICE'], places) - toUnits(r['DOWN.PAYMENT'], places), places);
  r['FINANCED.AMOUNT'] = financed;
  const t = financed === '' ? null : murabahaTerms({
    financed, method: code(rec['PROFIT.METHOD']), rate: plain(rec['PROFIT.RATE']), tenor: plain(rec.TENOR),
    frequency: code(rec['REPAYMENT.FREQ']), firstRepay: rec['FIRST.REPAY.DATE'], decimals: places,
  });
  r['PROFIT.AMOUNT'] = t?.profit ?? '';
  r['SALE.PRICE'] = t?.salePrice ?? '';
  r['NO.OF.INSTALMENTS'] = t ? String(t.n) : '';
  r['INSTALMENT.AMOUNT'] = t?.instalment ?? '';
  r['MATURITY.DATE'] = t?.maturity ?? '';
  if (blank(r['FINANCE.REF'])) r['FINANCE.REF'] = 'NEW';
  return r;
}

// The earliest date the bank can have held the asset: the possession date, or, when possession
// was confirmed without a date, the purchase date (possession is never before the purchase).
const possessedFrom = (purchase) => (blank(purchase?.['POSSESSION.DATE']) ? purchase?.['PURCHASE.DATE'] : purchase['POSSESSION.DATE']);
const tenorOf = (rec) => plain(rec.TENOR);

const checks = {
  inPossession: {
    text: 'ASSET NOT IN BANK POSSESSION',
    run(rec, rule, ctx) {
      const id = purchaseId(rec);
      if (!id) return null;
      const live = ctx.store.get(PURCHASE, 'LIVE', id);
      if (!live && ctx.store.get(PURCHASE, 'NAU', id) === null) return shortMsg(ctx, rule, `${id} MISSING`);
      return isAuthorised(ctx.store, PURCHASE, id) && code(live['POSSESSION.CONFIRMED']) === 'Y' ? null : fail(ctx, rule);
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must be an authorised asset purchase, with no unauthorised amendment pending, whose Possession Confirmed (POSSESSION.CONFIRMED) is Y; an unknown id is refused as missing`,
  },
  notSold: {
    text: 'ASSET ALREADY SOLD',
    run(rec, rule, ctx) {
      const id = purchaseId(rec);
      if (!id) return null;
      const live = ctx.store.get(PURCHASE, 'LIVE', id);
      const soldElsewhere = live && !blank(live['SALE.REF']) && code(live['SALE.REF']) !== code(ctx.recordId);
      return soldElsewhere || referencedBy(ctx.store, ctx.appDef.application, 'ASSET.PURCHASE', id, { exclude: ctx.recordId }).length ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must not be sold already, nor held by another sale, authorised or not`,
  },
  notBeforePossession: {
    text: 'SALE DATE BEFORE POSSESSION DATE',
    run(rec, rule, ctx) {
      const v = rec[rule.field];
      const from = possessedFrom(purchaseOf(ctx, rec));
      if (blank(v) || blank(from) || !parseT24Date(v) || !parseT24Date(from)) return null;
      return v < from ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} cannot be before the purchase's possession date (its purchase date when possession was confirmed without a date)`,
  },
  notPast: {
    text: 'SALE DATE CANNOT BE IN THE PAST',
    run(rec, rule, ctx) {
      const v = rec[rule.field];
      return !blank(v) && parseT24Date(v) && v < ctx.today ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} cannot be before the business date`,
  },
  rateBand: {
    text: 'PROFIT RATE OUTSIDE PERMITTED RANGE',
    run(rec, rule, ctx) {
      const p = productOfSale(ctx, rec);
      const rate = Number(plain(rec[rule.field]));
      if (!p || blank(rec[rule.field]) || Number.isNaN(rate)) return null;
      return rate < Number(p['RATE.MIN']) || rate > Number(p['RATE.MAX']) ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `Senior override when ${fieldRef(appDef, rule.field)} is outside the rate band of the request's product`,
  },
  tenorMultiple: {
    text: 'TENOR NOT A MULTIPLE OF REPAYMENT FREQUENCY',
    run(rec, rule, ctx) {
      const months = PERIOD_MONTHS[code(rec['REPAYMENT.FREQ'])];
      const tenor = tenorOf(rec);
      if (!months || tenor === '') return null;
      return /^\d+$/.test(tenor) && Number(tenor) % months === 0 ? null : fail(ctx, rule);
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} (months) must be a whole number of repayment periods of ${fieldRef(appDef, 'REPAYMENT.FREQ')} (1 month for M, 3 for Q)`,
  },
  tenorWithinProduct: {
    text: 'TENOR EXCEEDS PRODUCT MAXIMUM',
    run: (rec, rule, ctx) => request.checks.maxTenor.run({ ...rec, PRODUCT: requestOf(ctx, purchaseOf(ctx, rec))?.PRODUCT ?? '' }, rule, ctx),
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} (months) must not exceed the maximum tenor of the request's product`,
  },
  charityGiven: {
    text: 'LATE PAYMENT CHARITY UNDERTAKING REQUIRED',
    run: (rec, rule, ctx) => (code(rec[rule.field]) === 'Y' ? null : fail(ctx, rule)),
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must be Y: the customer undertakes to give any late payment charge to charity`,
  },
  settlementAccount: {
    text: 'NO SETTLEMENT ACCOUNT FOR CUSTOMER IN <CCY>',
    run(rec, rule, ctx) {
      if (blank(rec.CUSTOMER) || blank(rec.CURRENCY) || settlementAccount(ctx, rec.CUSTOMER, rec.CURRENCY)) return null;
      return { text: `NO SETTLEMENT ACCOUNT FOR CUSTOMER IN ${code(rec.CURRENCY)}` };
    },
    describe: (rule, appDef) => `The ${fieldRef(appDef, 'CUSTOMER')} needs a live account in the ${fieldRef(appDef, 'CURRENCY')} of the sale`,
  },
};

// Commit of a sale: the finance reference replaces NEW (one already allocated is kept), from the
// ISLAMIC.FINANCE id sequence, which loan arrangements share.
function onCommit(ctx, rec) {
  if (!blank(rec['FINANCE.REF']) && code(rec['FINANCE.REF']) !== 'NEW') return rec;
  return { ...rec, 'FINANCE.REF': allocateId(ctx.store, ctx.release.apps.get(FINANCE), ctx.today) };
}

const TERMS = ['CUSTOMER', 'CURRENCY', 'ASSET.PURCHASE', 'COST.PRICE', 'DOWN.PAYMENT', 'FINANCED.AMOUNT', 'PROFIT.METHOD',
  'PROFIT.RATE', 'PROFIT.AMOUNT', 'SALE.PRICE', 'SALE.DATE', 'TENOR', 'REPAYMENT.FREQ', 'FIRST.REPAY.DATE',
  'NO.OF.INSTALMENTS', 'INSTALMENT.AMOUNT', 'MATURITY.DATE', 'SETTLEMENT.ACCOUNT'];

// Authorising a sale re-checks the chain (any failure throws and so rolls the authorisation back):
// the finance must not exist yet and the asset must still be in the bank's possession and unsold.
// It then creates the LIVE finance with the sale's terms and audit trail, and moves the purchase to
// SOLD and the request to FINANCED (history kept).
function afterAuthorise(ctx, rec) {
  const finId = code(rec['FINANCE.REF']);
  if (ctx.store.get(FINANCE, 'LIVE', finId)) throw new T24Error(`FINANCE ${finId} ALREADY CREATED`);
  const pid = purchaseId(rec);
  const purchase = ctx.store.get(PURCHASE, 'LIVE', pid);
  if (!purchase) throw new T24Error(`${pid} MISSING`);
  if (code(purchase.STAGE) === 'SOLD' || !blank(purchase['SALE.REF'])) throw new T24Error('ASSET ALREADY SOLD');
  if (!isAuthorised(ctx.store, PURCHASE, pid) || code(purchase['POSSESSION.CONFIRMED']) !== 'Y') throw new T24Error('ASSET NOT IN BANK POSSESSION');
  const rid = code(purchase['ASSET.REQUEST']);
  const req = ctx.store.get(REQUEST, 'LIVE', rid);
  if (!req) throw new T24Error(`${rid} MISSING`);
  const finance = {
    ...Object.fromEntries(TERMS.map((f) => [f, rec[f] ?? ''])),
    PRODUCT: req.PRODUCT ?? '',
    'ASSET.REQUEST': rid,
    'ASSET.TYPE': purchase['ASSET.TYPE'] ?? req['ASSET.TYPE'] ?? '',
    'ORIG.SALE': ctx.recordId,
    'FIN.STATUS': 'CURRENT',
    'CURR.NO': '1',
  };
  for (const f of ['INPUTTER', 'AUTHORISER', 'DATE.TIME', 'CO.CODE', 'DEPT.CODE']) finance[f] = rec[f];
  ctx.store.put(FINANCE, 'LIVE', finId, finance);
  const audit = { inputter: rec.INPUTTER, authoriser: rec.AUTHORISER };
  systemUpdate(ctx, PURCHASE, pid, { STAGE: 'SOLD', 'SALE.REF': ctx.recordId }, audit);
  systemUpdate(ctx, REQUEST, rid, { STAGE: 'FINANCED' }, audit);
}

// An authorised sale has created its finance and is never amended.
function beforeAmend(ctx, live) {
  throw new T24Error(`FINANCE ${code(live['FINANCE.REF'])} ALREADY CREATED`);
}

export default { defaults, derive, checks, onCommit, afterAuthorise, beforeAmend };
