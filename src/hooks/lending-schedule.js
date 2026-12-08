// LOAN.SCHEDULE (§4.8): the computed enquiry behind `compute: lending.schedule`. Repayment schedule
// of a LIVE arrangement from buildSchedule, on the disbursed principal or, before any drawdown,
// projected on the commitment.
import { displayDate } from '../engine/dates.js';
import { T24Error } from '../engine/errors.js';
import { buildSchedule } from './loan-schedule.js';
import { decimalsOf, toUnits } from './limit.js';

const PROJECTED = 'PROJECTED – NOT YET DISBURSED';

export function schedule(ctx, criteria) {
  const id = String(criteria.find((c) => c.field === '@ID')?.value ?? '').trim().toUpperCase();
  const a = ctx.store.get('AA.ARRANGEMENT', 'LIVE', id);
  if (!a) throw new T24Error('RECORD NOT FOUND');
  const places = decimalsOf(ctx.store, a.CURRENCY) ?? 0;
  const disbursed = (toUnits(a['TOTAL.DISBURSED'], places) ?? 0n) > 0n;
  const basis = ctx.store.get('CURRENCY', 'LIVE', a.CURRENCY)?.['DAY.BASIS'];
  const rows = buildSchedule({
    principal: disbursed ? a['TOTAL.DISBURSED'] : a['COMMITMENT.AMOUNT'],
    rate: a['FIXED.RATE'],
    effective: a['EFFECTIVE.DATE'],
    firstPayment: a['FIRST.PAYMENT.DATE'],
    maturity: a['MATURITY.DATE'],
    frequency: a['PAYMENT.FREQ'],
    type: a['PAYMENT.TYPE'],
    decimals: places,
    basisDays: basis,
  });
  return {
    ...(disbursed ? {} : { note: PROJECTED }),
    rows: rows.map((r) => ({ id: String(r.no), cells: [String(r.no), displayDate(r.date), r.principal, r.interest, r.total, r.outstanding] })),
  };
}
