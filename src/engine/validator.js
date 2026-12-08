import { parseT24Date } from './dates.js';
import { getCheck } from './checks.js';

const blank = (v) => v === undefined || v === null || String(v).trim() === '';
const linkOf = (fd) => fd.linkLabel ?? fd.label.toUpperCase();

export function makeMsg(fieldDef, fullText, { override = false, senior = false } = {}) {
  const msg = {};
  if (fieldDef) msg.field = fieldDef.name;
  if (override) {
    msg.text = fullText;
    if (senior) msg.senior = true;
    return msg;
  }
  const link = fieldDef ? linkOf(fieldDef) : null;
  if (link && fullText.startsWith(link + ' ')) {
    msg.link = link;
    msg.text = fullText.slice(link.length + 1);
  } else {
    msg.text = fullText;
  }
  if (senior) msg.senior = true;
  return msg;
}

function normValue(fd, v) {
  if (typeof v !== 'string') return v;
  let s = v.trim();
  if (fd.type === 'date') return s === '' ? s : parseT24Date(s) ?? s;
  if (fd.type === 'amount') return s.replace(/,/g, '');
  if (['lookup', 'select', 'radio'].includes(fd.type)) return s.toUpperCase();
  return s;
}

export function normalise(appDef, record, ctx) {
  const out = { ...record };
  for (const [name, fd] of appDef.fields) {
    if (!(name in out) || fd.type === 'display') continue;
    if (fd.multi) {
      const arr = (Array.isArray(out[name]) ? out[name] : [out[name]]).map((v) => normValue(fd, v));
      while (arr.length && blank(arr.at(-1))) arr.pop();
      out[name] = arr;
    } else {
      out[name] = normValue(fd, out[name]);
    }
  }
  return out;
}

const NUMERIC = /^-?(\d+\.?\d*|\.\d+)$/;

function autoChecks(fd, v, ctx) {
  const m = (text) => ({ field: fd.name, link: linkOf(fd), text });
  if (blank(v)) return fd.mandatory ? [m('INPUT MISSING')] : [];
  const s = String(v);
  if ((fd.type === 'number' || fd.type === 'amount') && !NUMERIC.test(s)) return [m('NOT NUMERIC')];
  if (fd.type === 'date' && parseT24Date(s) !== s) return [m('INVALID DATE')];
  if ((fd.type === 'select' || fd.type === 'radio') && !(fd.options ?? []).map(String).includes(s)) return [m('INVALID OPTION')];
  // lookupCheck: false leaves the target's status to the application's own rules.
  if (fd.type === 'lookup' && fd.lookupCheck !== false && !ctx.store.get(fd.lookup, 'LIVE', s)) return [m(`${s} MISSING`)];
  return [];
}

function decimalsCheck(fd, v, rec, ctx) {
  if (fd.type !== 'amount' || !fd.decimalsFrom || blank(v)) return null;
  const ccy = rec[fd.decimalsFrom];
  if (blank(ccy)) return null;
  const cur = ctx.store.get('CURRENCY', 'LIVE', String(ccy).trim().toUpperCase());
  if (!cur || blank(cur.DECIMALS)) return null;
  const places = (String(v).split('.')[1] ?? '').length;
  return places > Number(cur.DECIMALS) ? { field: fd.name, link: linkOf(fd), text: 'TOO MANY DECIMALS FOR CURRENCY' } : null;
}

function resolveCheck(appDef, name) {
  const dot = name.indexOf('.');
  const c = dot >= 0 ? appDef.hooks?.checks?.[name.slice(dot + 1)] : getCheck(name);
  if (!c) throw new Error(`${appDef.key ?? appDef.application}: unknown check "${name}"`);
  return c;
}

// The record as seen by a rule on value `i` of multi-value field `name`: that field holds the one
// value, and every other multi-value field holds its value at the same position (T24 associated
// multi-values, e.g. LEGAL.EXP.DATE.2 is checked against LEGAL.ISS.DATE.2).
function alignedView(appDef, record, name, v, i) {
  const view = { ...record, [name]: v };
  for (const [n, f] of appDef.fields) {
    if (n !== name && f.multi && Array.isArray(record[n])) view[n] = record[n][i];
  }
  return view;
}

export function validate(appDef, record, ctx0) {
  const ctx = { ...ctx0, appDef };
  const errors = [];
  const overrides = [];
  const route = (rule, res, mv) => {
    for (const msg of [res].flat().filter(Boolean)) {
      if (mv !== undefined && msg.mv === undefined) msg.mv = mv;
      if (rule.override) {
        const o = { ...msg };
        delete o.link;
        if (rule.senior) o.senior = true;
        overrides.push(o);
      } else {
        errors.push(msg);
      }
    }
  };
  const runRule = (rule, rec, mv) => route(rule, resolveCheck(appDef, rule.check).run(rec, rule, ctx), mv);

  for (const [name, fd] of appDef.fields) {
    if (fd.type === 'display') continue;
    const raw = record[name];
    const vals = fd.multi ? (Array.isArray(raw) ? raw : [raw]).filter((x, i, a) => !(i >= a.length && blank(x))) : [raw];
    const list = fd.multi && vals.length === 0 ? [undefined] : vals;
    list.forEach((v, i) => {
      const mv = fd.multi ? i + 1 : undefined;
      if (fd.multi && i > 0 && blank(v)) return; // only the first value can be "missing"
      const auto = autoChecks(fd, v, ctx);
      const dec = auto.length ? null : decimalsCheck(fd, v, record, ctx);
      const len = !auto.length && !blank(v) && fd.maxLength && String(v).length > fd.maxLength
        ? { field: fd.name, link: linkOf(fd), text: 'TOO MANY CHARACTERS' } : null;
      for (const msg of [...auto, dec, len].filter(Boolean)) {
        if (mv !== undefined) msg.mv = mv;
        errors.push(msg);
      }
      if (auto.length || dec || len) return;
      const view = fd.multi ? alignedView(appDef, record, name, v, i) : record;
      for (const rule of fd.rules) runRule({ ...rule, field: rule.field ?? name }, view, mv);
    });
  }
  for (const rule of appDef.rules ?? []) runRule(rule, record);
  return { errors, overrides };
}
