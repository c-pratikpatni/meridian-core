// IS.ASSET.PURCHASE,MURABAHA hooks: defaults and derivations from the asset request, the chain
// checks (the request is authorised and held by no other purchase), the date and down payment
// checks, the update of the request when the purchase is authorised, and the refusal to amend a
// purchase a sale already refers to.
import { T24Error } from '../engine/errors.js';
import { fieldRef } from '../engine/checks.js';
import { fromUnits, toUnits } from '../engine/decimal.js';
import { parseT24Date } from '../engine/dates.js';
import { systemUpdate } from '../engine/lifecycle.js';
import { blank, code, decimalsOf, fail, isAuthorised, referencedBy, shortMsg } from './murabaha-common.js';
import { assetValue } from './murabaha-request.js';

const REQUEST = 'IS.ASSET.REQUEST';
const SALE = 'IS.MURABAHA.SALE';
const plain = (v) => String(v ?? '').trim().replace(/,/g, '');
// The request the purchase names: its LIVE record, else the unauthorised one (so that the screen is
// filled in and only the chain check speaks); null when unknown.
function requestOf(ctx, rec) {
  if (blank(rec['ASSET.REQUEST'])) return null;
  const id = code(rec['ASSET.REQUEST']);
  return ctx.store.get(REQUEST, 'LIVE', id) ?? ctx.store.get(REQUEST, 'NAU', id);
}
const vendorOf = (ctx, id) => (blank(id) ? null : ctx.store.get('VENDOR', 'LIVE', code(id)));

// Supplier, quantity and unit price come from the request when blank and again when the request was
// changed (ctx.changedField); the vendor account from the supplier's payment account when blank and
// whenever the supplier changed, by the user or by the new request. Amounts, the possession flag
// and the stage start as the application defines them; the purchase date is the business date.
function defaults(rec, ctx) {
  const r = { ...rec };
  const requestChanged = ctx.changedField === 'ASSET.REQUEST';
  const req = requestOf(ctx, r);
  let supplierChanged = ctx.changedField === 'SUPPLIER';
  if (req) {
    for (const [name, from] of [['SUPPLIER', 'SUPPLIER'], ['QUANTITY', 'QUANTITY'], ['UNIT.PRICE', 'UNIT.PRICE']]) {
      if (blank(r[name]) || requestChanged) {
        if (name === 'SUPPLIER' && code(r.SUPPLIER) !== code(req[from])) supplierChanged = true;
        r[name] = req[from];
      }
    }
  }
  const vendor = vendorOf(ctx, r.SUPPLIER);
  if (vendor && (blank(r['VENDOR.ACCOUNT']) || supplierChanged)) r['VENDOR.ACCOUNT'] = vendor['PAYMENT.ACCOUNT'] ?? '';
  if (blank(r['PURCHASE.DATE'])) r['PURCHASE.DATE'] = ctx.today;
  if (blank(r.STAGE)) r.STAGE = 'PURCHASED';
  return r;
}

// round(QUANTITY x UNIT.PRICE) + ADDITIONAL.COSTS at the currency decimals, exact; blank while an
// input is missing or not a plain number.
function costPrice(rec, ctx) {
  const places = decimalsOf(ctx.store, rec.CURRENCY);
  const value = assetValue({ QUANTITY: rec.QUANTITY, 'UNIT.PRICE': rec['UNIT.PRICE'], CURRENCY: rec.CURRENCY }, ctx);
  const extra = blank(rec['ADDITIONAL.COSTS']) ? 0n : toUnits(plain(rec['ADDITIONAL.COSTS']), places ?? 0);
  if (places === null || value === '' || extra === null) return '';
  return fromUnits(toUnits(value, places) + extra, places);
}

function derive(rec, ctx) {
  const req = requestOf(ctx, rec);
  const r = { ...rec, CUSTOMER: req?.CUSTOMER ?? '', CURRENCY: req?.CURRENCY ?? '', 'ASSET.TYPE': req?.['ASSET.TYPE'] ?? '' };
  r['COST.PRICE'] = costPrice(r, ctx);
  return r;
}

// Present, with the other record in the chain: an unknown id is a linked "<id> MISSING" message.
const requestId = (rec) => code(rec['ASSET.REQUEST']);

const checks = {
  requestAuthorised: {
    text: 'ASSET REQUEST NOT AUTHORISED',
    run(rec, rule, ctx) {
      const id = requestId(rec);
      if (!id) return null;
      if (ctx.store.get(REQUEST, 'LIVE', id) === null && ctx.store.get(REQUEST, 'NAU', id) === null) return shortMsg(ctx, rule, `${id} MISSING`);
      return isAuthorised(ctx.store, REQUEST, id) ? null : fail(ctx, rule);
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must be an authorised asset request: not only unauthorised, and with no unauthorised amendment pending; an unknown id is refused as missing`,
  },
  requestUnused: {
    text: 'ASSET REQUEST ALREADY PURCHASED',
    run(rec, rule, ctx) {
      const id = requestId(rec);
      if (!id) return null;
      return referencedBy(ctx.store, ctx.appDef.application, 'ASSET.REQUEST', id, { exclude: ctx.recordId }).length ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must not be held by another purchase, authorised or not`,
  },
  requestUnchanged: {
    text: 'ASSET REQUEST CANNOT BE CHANGED',
    run(rec, rule, ctx) {
      const live = ctx.store.get(ctx.appDef.application, 'LIVE', ctx.recordId);
      return live && code(live['ASSET.REQUEST']) !== requestId(rec) ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} cannot be changed once the purchase is authorised: the request it bought is already marked as purchased`,
  },
  downPaymentBelowCost: {
    text: 'DOWN PAYMENT MUST BE LESS THAN COST PRICE',
    run(rec, rule, ctx) {
      const places = decimalsOf(ctx.store, rec.CURRENCY);
      if (places === null || blank(rec['COST.PRICE']) || blank(rec[rule.field])) return null;
      const down = toUnits(plain(rec[rule.field]), places);
      const cost = toUnits(rec['COST.PRICE'], places);
      return down !== null && cost !== null && down >= cost ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must be less than ${fieldRef(appDef, 'COST.PRICE')}`,
  },
  possessionNotFuture: {
    text: 'POSSESSION DATE CANNOT BE IN THE FUTURE',
    run(rec, rule, ctx) {
      const v = rec[rule.field];
      const future = !blank(v) && parseT24Date(v) && v > ctx.today;
      return future && code(rec['POSSESSION.CONFIRMED']) === 'Y' ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} cannot be in the future once ${fieldRef(appDef, 'POSSESSION.CONFIRMED')} is Y`,
  },
  notBefore: {
    text: (rule, appDef) => `${fieldRef(appDef, rule.field)} cannot be before ${fieldRef(appDef, rule.than)}`,
    run(rec, rule, ctx) {
      const a = rec[rule.field];
      const b = rec[rule.than];
      if (blank(a) || blank(b) || !parseT24Date(a) || !parseT24Date(b)) return null;
      return a < b ? fail(ctx, rule) : null;
    },
    describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} cannot be before ${fieldRef(appDef, rule.than)}`,
  },
};

// The request moves to PURCHASED with this purchase as its PURCHASE.REF (history kept). A purchase
// authorised again after an amendment finds its own reference and changes nothing; any other
// holder, or a request that is gone, throws and so rolls the authorisation back.
function afterAuthorise(ctx, rec) {
  const id = requestId(rec);
  const req = ctx.store.get(REQUEST, 'LIVE', id);
  if (!req) throw new T24Error(`${id} MISSING`);
  if (code(req.STAGE) === 'REQUESTED' && blank(req['PURCHASE.REF'])) {
    systemUpdate(ctx, REQUEST, id, { STAGE: 'PURCHASED', 'PURCHASE.REF': ctx.recordId }, { inputter: rec.INPUTTER, authoriser: rec.AUTHORISER });
  } else if (req['PURCHASE.REF'] !== ctx.recordId) {
    throw new T24Error('ASSET REQUEST ALREADY PURCHASED');
  }
}

// A purchase a sale (authorised or not) already refers to can no longer be amended: the asset is
// sold. Until then it can, which is how possession is confirmed after the purchase.
function beforeAmend(ctx) {
  if (referencedBy(ctx.store, SALE, 'ASSET.PURCHASE', ctx.recordId).length) throw new T24Error('ASSET ALREADY SOLD');
}

export default { defaults, derive, checks, afterAuthorise, beforeAmend };
