// Exact decimal arithmetic shared by every module that handles money: BigInt minor units, never a
// float, rounded half up. Used by the Wakala profit, the loan and Murabaha schedules and the limits.

// "123.45" → {n: 12345n, scale: 2}. A plain non-negative decimal; the caller validates the shape.
export function parseDecimal(s) {
  const [i, f = ''] = s.split('.');
  return { n: BigInt(i + f), scale: f.length };
}

// Integer division rounded half up (non-negative operands).
export const divHalfUp = (num, den) => (2n * num + den) / (2n * den);

const AMOUNT = /^(-?)(\d+)(?:\.(\d*))?$/;

// "1,234.5" at 3 places → 1234500n (more decimals round half up); null when not a plain number.
export function toUnits(v, places) {
  const m = AMOUNT.exec(String(v ?? '').trim().replace(/,/g, ''));
  if (!m) return null;
  const frac = m[3] ?? '';
  let n = BigInt(m[2] + frac.slice(0, places).padEnd(places, '0'));
  if (frac.length > places && Number(frac[places]) >= 5) n += 1n;
  return m[1] ? -n : n;
}

// 1234500n at 3 places → "1234.500", or "1,234.500" with { group: true }.
export function fromUnits(n, places, { group = false } = {}) {
  const neg = n < 0n;
  const digits = (neg ? -n : n).toString().padStart(places + 1, '0');
  let int = places ? digits.slice(0, -places) : digits;
  if (group) int = int.replace(/\B(?=(\d{3})+$)/g, ',');
  return `${neg ? '-' : ''}${int}${places ? `.${digits.slice(-places)}` : ''}`;
}

const FIXED = 30; // fractional digits of the fixed-point used for (1+i)^-n
const ONE = 10n ** BigInt(FIXED);

// P·i / (1 − (1+i)^−n) in minor units, rounded half up once at the end. The periodic rate i is the
// exact fraction num/den; the power is repeated multiplication at FIXED digits. Rate 0 is P / n.
export function annuity(minor, { num, den }, n, places) {
  if (num === 0n) return divHalfUp(minor, BigInt(n));
  const i = divHalfUp(num * ONE, den);
  let pow = ONE;
  for (let k = 0; k < n; k++) pow = divHalfUp(pow * (ONE + i), ONE);
  const inv = divHalfUp(ONE * ONE, pow);
  const scaled = divHalfUp(minor * i * 10n ** BigInt(FIXED - places), ONE - inv); // P (scale FIXED) · i / (1 − inv)
  return divHalfUp(scaled, 10n ** BigInt(FIXED - places));
}
