// Murabaha profit, sale price and instalment schedule (design §6). Pure and exact: every amount is
// BigInt minor units, never a float. Total function: any blank or invalid input gives null.
import { addMonths, parseT24Date } from '../engine/dates.js';
import { annuity, divHalfUp, fromUnits, parseDecimal, toUnits } from '../engine/decimal.js';

const DECIMAL = /^\d+(\.\d+)?$/;
const MONTHS = { M: 1, Q: 3 };
const MAX_TENOR = 600; // months; keeps rounding drift far below one instalment

export function murabahaTerms({ financed, method, rate, tenor, frequency, firstRepay, decimals } = {}) {
  const places = Number(decimals);
  const p = MONTHS[frequency];
  const tenorText = String(tenor ?? '').trim();
  const months = Number(tenorText);
  const r = String(rate ?? '').trim();
  const first = parseT24Date(firstRepay);
  if (String(decimals ?? '').trim() === '' || !Number.isInteger(places) || places < 0 || places > 10 || !p || !first) return null;
  if (!['FLAT', 'REDUCING'].includes(method) || !DECIMAL.test(r)) return null;
  if (!/^\d+$/.test(tenorText) || months <= 0 || months > MAX_TENOR || months % p !== 0) return null;
  const F = toUnits(financed, places);
  if (F === null || F <= 0n) return null;

  const n = months / p;
  const R = parseDecimal(r);
  const bigN = BigInt(n);
  const dates = Array.from({ length: n }, (_, k) => addMonths(first, k * p)); // from the first date, not chained

  let instalment;
  let rowProfit; // (outstanding principal, row index, profit still unallocated) → this row's profit
  let profit;
  if (method === 'FLAT') {
    profit = divHalfUp(F * R.n * BigInt(months), 10n ** BigInt(R.scale) * 1200n);
    instalment = divHalfUp(F + profit, bigN);
    const level = profit / bigN; // floored, so the last row's remainder is never negative
    rowProfit = (_out, k, left) => (k === n - 1 ? left : level);
  } else {
    const periodic = { num: R.n * BigInt(p), den: 10n ** BigInt(R.scale) * 1200n }; // rate/100 × p/12
    instalment = annuity(F, periodic, n, places);
    rowProfit = (out) => divHalfUp(out * periodic.num, periodic.den);
  }

  const rows = [];
  let out = F;
  let profitLeft = method === 'FLAT' ? profit : 0n;
  let totalProfit = 0n;
  for (let k = 0; k < n; k++) {
    const rp = rowProfit(out, k, profitLeft);
    const last = k === n - 1;
    let principal = instalment - rp;
    if (principal < 0n) principal = 0n; // rounding drift on tiny amounts never makes a row negative
    if (last || principal > out) principal = out; // the last row clears the principal
    const row = principal + rp;
    out -= principal;
    profitLeft -= rp;
    totalProfit += rp;
    rows.push({ no: k + 1, date: dates[k], principal, profit: rp, instalment: row });
  }
  if (method === 'REDUCING') profit = totalProfit;
  const salePrice = F + profit;
  let due = salePrice;
  return {
    financed: fromUnits(F, places),
    profit: fromUnits(profit, places),
    salePrice: fromUnits(salePrice, places),
    n,
    instalment: fromUnits(instalment, places),
    maturity: dates[n - 1],
    rows: rows.map((x) => {
      due -= x.instalment;
      return { no: x.no, date: x.date, principal: fromUnits(x.principal, places), profit: fromUnits(x.profit, places), instalment: fromUnits(x.instalment, places), outstanding: fromUnits(due, places) };
    }),
  };
}
