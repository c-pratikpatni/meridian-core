const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DAY_MS = 86400000;

const pad = (n, w) => String(n).padStart(w, '0');

function isValid(y, m, d) {
  if (m < 1 || m > 12 || d < 1) return false;
  return d <= new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function build(y, m, d) {
  return isValid(y, m, d) ? pad(y, 4) + pad(m, 2) + pad(d, 2) : null;
}

function toUtc(d) {
  return Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8));
}

function fromUtc(ms) {
  const dt = new Date(ms);
  return pad(dt.getUTCFullYear(), 4) + pad(dt.getUTCMonth() + 1, 2) + pad(dt.getUTCDate(), 2);
}

export function parseT24Date(input) {
  const s = String(input ?? '').trim().toUpperCase();
  let m;
  if ((m = /^(\d{4})(\d{2})(\d{2})$/.exec(s))) return build(+m[1], +m[2], +m[3]);
  if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s))) return build(+m[1], +m[2], +m[3]);
  if ((m = /^(\d{1,2}) ([A-Z]{3}) (\d{4})$/.exec(s))) {
    const mon = MONTHS.indexOf(m[2]);
    return mon < 0 ? null : build(+m[3], mon + 1, +m[1]);
  }
  return null;
}

export function displayDate(d) {
  return `${d.slice(6, 8)} ${MONTHS[+d.slice(4, 6) - 1]} ${d.slice(0, 4)}`;
}

export function julian(d) {
  const day = Math.round((toUtc(d) - Date.UTC(+d.slice(0, 4), 0, 1)) / DAY_MS) + 1;
  return d.slice(2, 4) + pad(day, 3);
}

export function addMonths(d, n) {
  const total = +d.slice(0, 4) * 12 + (+d.slice(4, 6) - 1) + n;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return build(y, m, Math.min(+d.slice(6, 8), last));
}

export function daysBetween(a, b) {
  return Math.round((toUtc(b) - toUtc(a)) / DAY_MS);
}

export function dayOfWeek(d) {
  return new Date(toUtc(d)).getUTCDay();
}

export function applyTenor(input, start) {
  const m = /^(\d+)([MD])$/.exec(String(input ?? '').trim().toUpperCase());
  if (!m) return null;
  const n = +m[1];
  return m[2] === 'M' ? addMonths(start, n) : fromUtc(toUtc(start) + n * DAY_MS);
}

// Bahrain weekend: Friday (5) and Saturday (6).
export function isHoliday(d, holidays) {
  const dow = dayOfWeek(d);
  return dow === 5 || dow === 6 || holidays.has(d);
}
