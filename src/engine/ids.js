import { julian } from './dates.js';

const X5_MAX = 36 ** 5 - 1;

export function formatId(format, { today, seq }) {
  if (format.includes('{X5}') && seq > X5_MAX) throw new Error(`ID SEQUENCE EXHAUSTED FOR ${format}`);
  return format
    .replaceAll('{X5}', Number(seq).toString(36).toUpperCase().padStart(5, '0'))
    .replaceAll('{YYDDD}', julian(today))
    .replaceAll('{SEQ5}', String(seq).padStart(5, '0'))
    .replaceAll('{SEQ}', String(seq));
}

export function seqKey(app, format, today) {
  const resolved = format
    .replaceAll('{YYDDD}', julian(today))
    .replaceAll(/\{(?:SEQ\d*|X5)\}/g, '');
  return app + ':' + resolved;
}

const WEIGHTS = [10, 9, 8, 7, 6, 5, 4, 3, 2];

// Returns the check digit for a 9-digit base, or null when the check would be 10 (skip that base).
export function mod11CheckDigit(base9) {
  const sum = WEIGHTS.reduce((acc, w, i) => acc + w * Number(base9[i]), 0);
  const check = (11 - (sum % 11)) % 11;
  return check === 10 ? null : check;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PLACEHOLDER = /\{(YYDDD|X5|SEQ\d*)\}/gi;

// True when a typed id fits the application's id format: {SEQ} is digits, {YYDDD} and {SEQ5}
// (any {SEQn}) are exactly that many digits, literal parts match as-is. ACCOUNT is 10 digits
// whose last digit is the mod-11 check digit of the first nine.
export function idMatchesFormat(format, id) {
  const s = String(id ?? '');
  if (format === 'ACCOUNT') {
    if (!/^\d{10}$/.test(s)) return false;
    return mod11CheckDigit(s.slice(0, 9)) === Number(s[9]);
  }
  let re = '';
  let last = 0;
  for (const m of String(format).matchAll(PLACEHOLDER)) {
    re += escapeRe(format.slice(last, m.index));
    const p = m[1].toUpperCase();
    re += p === 'YYDDD' ? '\\d{5}' : p === 'X5' ? '[0-9A-Z]{5}' : p === 'SEQ' ? '\\d+' : `\\d{${p.slice(3)}}`;
    last = m.index + m[0].length;
  }
  re += escapeRe(String(format).slice(last));
  return new RegExp(`^${re}$`).test(s);
}

// An id is in use when it is in LIVE or NAU, or has history (HIS keys are '<id>;<n>').
function idsInUse(store, app) {
  const his = new Set(store.list(app, 'HIS').map(({ id }) => id.slice(0, id.lastIndexOf(';'))));
  return (id) => his.has(id) || Boolean(store.get(app, 'LIVE', id) ?? store.get(app, 'NAU', id));
}

// Allocates the next free ID for an application (never one already in use, e.g. typed by hand).
// ACCOUNT format: 9-digit sequence + mod-11 check digit. id.sequence: <APPLICATION> takes the
// number from that application's sequence; an id in use in any application of the sequence
// (id.sequenceApps, set by loadRelease; else this one and the sequence owner) is skipped.
export function allocateId(store, appDef, today) {
  const { format, start, sequence } = appDef.id;
  const seqApp = sequence ?? appDef.application;
  const apps = appDef.id.sequenceApps ?? [...new Set([seqApp, appDef.application])];
  const checks = apps.map((app) => idsInUse(store, app));
  for (;;) {
    const id = nextId(store, seqApp, format, start, today);
    if (!checks.some((inUse) => inUse(id))) return id;
  }
}

function nextId(store, app, format, start, today) {
  if (format === 'ACCOUNT') {
    const key = seqKey(app, 'ACCOUNT', today);
    for (;;) {
      const base = String(store.nextSeq(key, start ?? 1)).padStart(9, '0');
      const check = mod11CheckDigit(base);
      if (check !== null) return base + check;
    }
  }
  const seq = store.nextSeq(seqKey(app, format, today), start ?? 1);
  return formatId(format, { today, seq });
}
