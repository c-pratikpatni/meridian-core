// AA.ARRANGEMENT.ACTIVITY,LENDING.DISBURSE (§4.6), dispatched to from the lending hooks: the
// arrangement's customer, currency, commitment, undrawn amount and payout account, the drawdown
// checks, and the system update of the arrangement on authorise.
import { T24Error } from '../engine/errors.js';
import { systemUpdate } from '../engine/lifecycle.js';
import { makeMsg } from '../engine/validator.js';
import { decimalsOf, fromUnits, toUnits } from './limit.js';

const ACT = 'AA.ARRANGEMENT.ACTIVITY';
const ARR = 'AA.ARRANGEMENT';
export const DISBURSE = 'LENDING-DISBURSE-COMMITMENT';

const blank = (v) => v === undefined || v === null || String(v).trim() === '';
const code = (v) => String(v ?? '').trim().toUpperCase();
const arrangementOf = (rec, ctx) => (blank(rec.ARRANGEMENT) ? null : ctx.store.get(ARR, 'LIVE', code(rec.ARRANGEMENT)));

// Commitment less TOTAL.DISBURSED of the LIVE arrangement and less its unauthorised drawdowns
// (INAU only: a held IHLD one is not counted; and not excludeActivity, the one being edited), at the currency decimals; '' when not LIVE.
export function undrawn(store, arrangementId, { excludeActivity } = {}) {
  const a = store.get(ARR, 'LIVE', arrangementId);
  if (!a) return '';
  const places = decimalsOf(store, a.CURRENCY) ?? 0;
  let left = (toUnits(a['COMMITMENT.AMOUNT'], places) ?? 0n) - (toUnits(a['TOTAL.DISBURSED'], places) ?? 0n);
  for (const { id, rec } of store.list(ACT, 'NAU')) {
    if (id !== excludeActivity && rec.ACTIVITY === DISBURSE && rec.ARRANGEMENT === arrangementId && rec['RECORD.STATUS'] === 'INAU') left -= toUnits(rec.AMOUNT, places) ?? 0n;
  }
  return fromUnits(left, places);
}

// Effective date the business date; payout account the arrangement's (again when the arrangement
// fired the refresh).
function defaults(rec, ctx) {
  const r = { ...rec, ACTIVITY: DISBURSE };
  if (blank(r['EFFECTIVE.DATE'])) r['EFFECTIVE.DATE'] = ctx.today;
  const a = arrangementOf(r, ctx);
  if (a && (blank(r['PAYOUT.ACCOUNT']) || ctx.changedField === 'ARRANGEMENT')) r['PAYOUT.ACCOUNT'] = a['PAYOUT.ACCOUNT'] ?? '';
  return r;
}

// The arrangement's customer, currency and commitment, and what is left to draw besides this activity.
function derive(rec, ctx) {
  const a = arrangementOf(rec, ctx);
  return {
    ...rec,
    CUSTOMER: a?.CUSTOMER ?? '',
    CURRENCY: a?.CURRENCY ?? '',
    'COMMITMENT.AMOUNT': a?.['COMMITMENT.AMOUNT'] ?? '',
    UNDRAWN: a ? undrawn(ctx.store, code(rec.ARRANGEMENT), { excludeActivity: ctx.recordId }) : '',
  };
}

// ---------- checks ----------
const fail = (ctx, rule) => makeMsg(ctx.appDef.fields.get(rule.field), rule.error);

const checks = {
  notBeforeStart: {
    run(rec, rule, ctx) {
      const a = arrangementOf(rec, ctx);
      return a && !blank(rec['EFFECTIVE.DATE']) && rec['EFFECTIVE.DATE'] < a['EFFECTIVE.DATE'] ? fail(ctx, rule) : null;
    },
    describe: () => "The drawdown cannot be before the arrangement's effective date",
  },
  beforeMaturity: {
    run(rec, rule, ctx) {
      const a = arrangementOf(rec, ctx);
      return a && !blank(rec['EFFECTIVE.DATE']) && !blank(a['MATURITY.DATE']) && rec['EFFECTIVE.DATE'] >= a['MATURITY.DATE'] ? fail(ctx, rule) : null;
    },
    describe: () => "The drawdown must be before the arrangement's maturity date",
  },
  positive: {
    run(rec, rule, ctx) {
      const amt = toUnits(rec.AMOUNT, (String(rec.AMOUNT ?? '').split('.')[1] ?? '').length); // exact, no rounding
      return amt !== null && amt <= 0n ? fail(ctx, rule) : null;
    },
    describe: () => 'The amount must be greater than zero',
  },
  withinUndrawn: {
    run(rec, rule, ctx) {
      const left = undrawn(ctx.store, code(rec.ARRANGEMENT), { excludeActivity: ctx.recordId });
      const places = decimalsOf(ctx.store, rec.CURRENCY);
      if (blank(left) || places === null) return null;
      const amt = toUnits(rec.AMOUNT, places);
      return amt !== null && amt > toUnits(left, places) ? fail(ctx, rule) : null;
    },
    describe: () => 'The amount cannot exceed the commitment less the total disbursed and the other unauthorised drawdowns',
  },
  payoutAccount: {
    text: 'ACCOUNT NOT FOR CUSTOMER IN <currency>', // run time shows the arrangement currency code
    run(rec, rule, ctx) {
      const a = arrangementOf(rec, ctx);
      const acct = blank(rec['PAYOUT.ACCOUNT']) ? null : ctx.store.get('ACCOUNT', 'LIVE', code(rec['PAYOUT.ACCOUNT']));
      if (!a || !acct || (acct.CUSTOMER === a.CUSTOMER && acct.CURRENCY === a.CURRENCY)) return null;
      return makeMsg(ctx.appDef.fields.get(rule.field), `ACCOUNT NOT FOR CUSTOMER IN ${a.CURRENCY}`);
    },
    describe: () => "The payout account must be the arrangement customer's, in the arrangement currency",
  },
};

// The authorised drawdown updates its LIVE arrangement (history kept, CURR.NO + 1, the activity's
// audit trail): total disbursed + amount, undrawn = commitment − total disbursed, status CURRENT.
function afterAuthorise(ctx, rec) {
  const id = code(rec.ARRANGEMENT);
  const a = ctx.store.get(ARR, 'LIVE', id);
  if (!a) throw new T24Error(`ARRANGEMENT ${id} MISSING`); // rolls the authorisation back
  const places = decimalsOf(ctx.store, a.CURRENCY) ?? 0;
  const total = (toUnits(a['TOTAL.DISBURSED'], places) ?? 0n) + (toUnits(rec.AMOUNT, places) ?? 0n);
  systemUpdate(ctx, ARR, id, {
    'TOTAL.DISBURSED': fromUnits(total, places),
    UNDRAWN: fromUnits((toUnits(a['COMMITMENT.AMOUNT'], places) ?? 0n) - total, places),
    'ARR.STATUS': 'CURRENT',
  }, { inputter: rec.INPUTTER, authoriser: rec.AUTHORISER });
}

export default { defaults, derive, checks, afterAuthorise };
