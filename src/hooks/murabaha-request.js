// IS.ASSET.REQUEST,MURABAHA hooks: the stage and asset value derivations, the Sharia and product
// checks of the request, and the refusal to amend a request a purchase already refers to.
import { T24Error } from '../engine/errors.js';
import { fieldRef } from '../engine/checks.js';
import { divHalfUp, fromUnits, parseDecimal, toUnits } from '../engine/decimal.js';
import { blank, code, customerOf, decimalsOf, fail, productOf, referencedBy, shortMsg, values } from './murabaha-common.js';

const PURCHASE = 'IS.ASSET.PURCHASE';
const DECIMAL = /^\d+(\.\d+)?$/;
const plain = (v) => String(v ?? '').trim().replace(/,/g, '');
const POSITIVE = 'MUST BE GREATER THAN ZERO';
const MIN_TEXT = 'ASSET VALUE BELOW MINIMUM FOR PRODUCT';

// STAGE shows REQUESTED until a later step moves it on.
function defaults(rec) {
  return blank(rec.STAGE) ? { ...rec, STAGE: 'REQUESTED' } : rec;
}

// round_half_up(QUANTITY x UNIT.PRICE) at the currency decimals, exact; blank while an input or the
// currency is missing or not a plain number.
export function assetValue(rec, ctx) {
  const places = decimalsOf(ctx.store, rec.CURRENCY);
  const q = plain(rec.QUANTITY);
  const p = plain(rec['UNIT.PRICE']);
  if (places === null || !DECIMAL.test(q) || !DECIMAL.test(p)) return '';
  const Q = parseDecimal(q);
  const P = parseDecimal(p);
  const scale = Q.scale + P.scale;
  const n = Q.n * P.n;
  const units = scale > places ? divHalfUp(n, 10n ** BigInt(scale - places)) : n * 10n ** BigInt(places - scale);
  return fromUnits(units, places);
}

function derive(rec, ctx) {
  return { ...rec, 'ASSET.VALUE': assetValue(rec, ctx) };
}

const positive = (v) => /^\d+(\.\d+)?$/.test(plain(v)) && /[1-9]/.test(plain(v));

const checks = {
  shariaCustomer: {
    text: 'CUSTOMER NOT SHARIA COMPLIANT',
    run(rec, rule, ctx) {
      const c = customerOf(ctx, rec.CUSTOMER);
      return c && code(c['SHARIA.COMPLIANT']) === 'N' ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)}: the customer must be Sharia compliant`,
  },
  assetPermissible: {
    text: 'ASSET TYPE NOT SHARIA PERMISSIBLE',
    run(rec, rule, ctx) {
      const t = blank(rec['ASSET.TYPE']) ? null : ctx.store.get('ASSET.TYPE', 'LIVE', code(rec['ASSET.TYPE']));
      return t && code(t.PERMISSIBLE) === 'N' ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)}: the asset type must be marked Sharia permissible`,
  },
  supplierNotCustomer: {
    text: 'SUPPLIER CANNOT BE THE CUSTOMER',
    run(rec, rule, ctx) {
      const v = blank(rec.SUPPLIER) ? null : ctx.store.get('VENDOR', 'LIVE', code(rec.SUPPLIER));
      return v && !blank(v.CUSTOMER) && code(v.CUSTOMER) === code(rec.CUSTOMER) ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)}: the supplier cannot be a vendor whose customer number is the request's ${fieldRef(appDef, 'CUSTOMER')}`,
  },
  promiseSigned: {
    text: 'PROMISE TO PURCHASE NOT SIGNED',
    run: (rec, rule, ctx) => (code(rec['PROMISE.SIGNED']) === 'Y' ? null : fail(ctx, rule)),
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must be Y: the customer's promise to purchase is signed`,
  },
  minimum: {
    text: MIN_TEXT,
    run(rec, rule, ctx) {
      const p = productOf(ctx, rec);
      const places = decimalsOf(ctx.store, rec.CURRENCY);
      if (!p || places === null || blank(rec['ASSET.VALUE'])) return null;
      const value = toUnits(rec['ASSET.VALUE'], places);
      const min = toUnits(p['MIN.AMOUNT'], places);
      // A zero value is already refused by `positive` on the quantity or the unit price.
      return value !== null && value > 0n && min !== null && value < min ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, 'ASSET.VALUE')} must be at least the product's minimum amount`,
  },
  currencyAllowed: {
    text: 'CURRENCY NOT ALLOWED FOR PRODUCT',
    run(rec, rule, ctx) {
      const p = productOf(ctx, rec);
      if (!p || blank(rec.CURRENCY)) return null;
      return values(p.CURRENCIES).map(code).includes(code(rec.CURRENCY)) ? null : fail(ctx, rule);
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must be one of the product's currencies`,
  },
  maxTenor: {
    text: 'TENOR EXCEEDS PRODUCT MAXIMUM',
    run(rec, rule, ctx) {
      const p = productOf(ctx, rec);
      const tenor = Number(plain(rec[rule.tenorField ?? rule.field]));
      if (!p || blank(p['MAX.TENOR.MONTHS']) || Number.isNaN(tenor)) return null;
      return tenor > Number(p['MAX.TENOR.MONTHS']) ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.tenorField ?? rule.field)} (months) must not exceed the product's maximum tenor`,
  },
  positive: {
    text: POSITIVE,
    run: (rec, rule, ctx) => (positive(rec[rule.field]) ? null : shortMsg(ctx, rule, POSITIVE)),
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must be greater than zero`,
  },
};

// A request a purchase (authorised or not) already refers to can no longer be amended.
function beforeAmend(ctx) {
  if (referencedBy(ctx.store, PURCHASE, 'ASSET.REQUEST', ctx.recordId).length) throw new T24Error('ASSET REQUEST ALREADY PURCHASED');
}

export default { defaults, derive, checks, beforeAmend };
