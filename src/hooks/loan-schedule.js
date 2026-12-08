// Repayment schedule maths for the corporate term loan (design §4.8). Pure and exact: every amount
// is BigInt minor units, never a float. Total function: blank or invalid inputs give no rows.
import { addMonths, daysBetween, parseT24Date } from '../engine/dates.js';
import { annuity, divHalfUp, fromUnits, parseDecimal } from '../engine/decimal.js';

const DECIMAL = /^\d+(\.\d+)?$/;
const MONTHS = { M: 1, Q: 3, H: 6 };

export function buildSchedule({ principal, rate, effective, firstPayment, maturity, frequency, type, decimals, basisDays }) {
  const p = String(principal ?? '').trim().replace(/,/g, '');
  const r = String(rate ?? '').trim();
  const places = Number(decimals);
  const eff = parseT24Date(effective);
  const first = parseT24Date(firstPayment);
  const mat = parseT24Date(maturity);
  const months = MONTHS[frequency];
  const basis = Number(basisDays);
  if (!DECIMAL.test(p) || !DECIMAL.test(r) || !Number.isInteger(places) || places < 0 || places > 10) return [];
  if (!eff || !first || !mat || !months || !['CONSTANT', 'LINEAR', 'BULLET'].includes(type) || !(basis > 0)) return [];
  if (!(first > eff && first <= mat)) return [];
  const P = parseDecimal(p);
  const minor = divHalfUp(P.n * 10n ** BigInt(places), 10n ** BigInt(P.scale));
  if (minor <= 0n) return [];

  // Dates: first payment, then k periods from it (not chained, so month-ends stay put), maturity last.
  const dates = [];
  for (let k = 0; ; k++) {
    const d = addMonths(first, k * months);
    if (d >= mat) break;
    dates.push(d);
  }
  dates.push(mat);
  const n = dates.length;

  const R = parseDecimal(r);
  const perYear = 12 / months;
  const fixed = type === 'CONSTANT' ? annuity(minor, { num: R.n, den: 10n ** BigInt(R.scale) * 100n * BigInt(perYear) }, n, places) : 0n;
  const level = type === 'LINEAR' ? divHalfUp(minor, BigInt(n)) : 0n;

  const rows = [];
  let outstanding = minor;
  let prev = eff;
  dates.forEach((date, k) => {
    const days = BigInt(daysBetween(prev, date));
    const interest = divHalfUp(outstanding * R.n * days, 10n ** BigInt(R.scale) * 100n * BigInt(basis));
    let part;
    if (k === n - 1) part = outstanding; // the last row clears the balance
    else if (type === 'CONSTANT') part = fixed > interest ? fixed - interest : 0n;
    else part = level;
    if (part > outstanding) part = outstanding;
    outstanding -= part;
    rows.push({
      no: k + 1,
      date,
      principal: fromUnits(part, places),
      interest: fromUnits(interest, places),
      total: fromUnits(part + interest, places),
      outstanding: fromUnits(outstanding, places),
    });
    prev = date;
  });
  return rows;
}
