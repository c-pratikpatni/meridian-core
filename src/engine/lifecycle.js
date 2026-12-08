// Maker-checker lifecycle: Input → Commit → INAU ($NAU) → Authorise (another user) → LIVE (+ HIS).
import { T24Error } from './errors.js';
import { canPerform } from './roles.js';
import * as locks from './locks.js';
import { allocateId, idMatchesFormat } from './ids.js';
import { displayDate } from './dates.js';
import { normalise, validate } from './validator.js';

const NOT_ALLOWED = 'EB-FUNT.NOT.ALLOWED.APP';
const OPEN_FUNCTIONS = ['I', 'A', 'S', 'V', 'D', 'R'];
const pad2 = (n) => String(n).padStart(2, '0');
const nowOf = (ctx) => (ctx.now ? ctx.now() : new Date());
const blankId = (id) => id === undefined || id === null || String(id).trim() === '';
const appKey = (appDef) => appDef.key ?? appDef.application;
const msg = (text) => ({ text });

// Input (I/commit/hold) is not allowed over a reversal waiting for authorisation.
function assertNoPendingReversal(nau) {
  if (nau?.['RECORD.STATUS'] === 'RNAU') throw new T24Error('REVERSAL PENDING AUTHORISATION');
}

function guard(ctx, appDef, fn) {
  if (!canPerform(ctx.user, fn)) throw new T24Error(NOT_ALLOWED);
  if (fn !== 'S' && fn !== 'V' && appDef.islamic && !ctx.company?.islamic) {
    throw new T24Error('APPLICATION NOT ALLOWED IN CONVENTIONAL COMPANY');
  }
  if (fn !== 'S' && fn !== 'V' && appDef.conventional && ctx.company?.islamic) {
    throw new T24Error('APPLICATION NOT ALLOWED IN ISLAMIC COMPANY');
  }
  if (appDef.seeOnly && !['S', 'V', 'L', 'E'].includes(fn)) throw new T24Error(NOT_ALLOWED);
  if (appDef.noReverse && fn === 'R') throw new T24Error(NOT_ALLOWED);
}

// An application tied to one version (versionField) refuses I/A/D on an existing record of another
// version; authorised (LIVE-only) activities cannot be amended. Checked when the record is opened
// and again on commit, hold, authorise and delete (a stale screen may post after the record moved on).
function assertVersion(appDef, fn, nau, live) {
  const vf = appDef.versionField;
  if (!vf) return;
  const rec = nau ?? live;
  if (!rec) return;
  if (rec[vf.field] && String(rec[vf.field]) !== vf.value) throw new T24Error(`${vf.field} BELONGS TO ANOTHER VERSION`);
  if (fn === 'I' && !nau && live) throw new T24Error(`${vf.field} ALREADY AUTHORISED`);
}

const hookCtx = (ctx, appDef, id) => ({ ...ctx, appDef, ...(id !== undefined ? { recordId: String(id) } : {}) });

function dateTime(d) {
  return String(d.getFullYear()).slice(2) + pad2(d.getMonth() + 1) + pad2(d.getDate()) + pad2(d.getHours()) + pad2(d.getMinutes());
}

export function txnComplete(id, appDef, fn, now, today) {
  const time = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
  return `Txn Complete: ${id} ${time} ${displayDate(today)} ${appKey(appDef)} ${fn}`;
}
const done = (ctx, appDef, id, fn) => txnComplete(id, appDef, fn, nowOf(ctx), ctx.today);

// Next CURR.NO: max(LIVE CURR.NO, highest <n> among HIS keys '<id>;<n>') + 1, so a re-entered
// (e.g. reversed) id continues its sequence and never collides with existing history.
function nextCurrNo(store, app, id, live) {
  let max = Number(live?.['CURR.NO']) || 0;
  const prefix = `${id};`;
  for (const { id: hid } of store.list(app, 'HIS')) {
    if (hid.startsWith(prefix)) max = Math.max(max, Number(hid.slice(prefix.length)) || 0);
  }
  return max + 1;
}

// Stamps the input audit fields; seq = nextCurrNo (CURR.NO+1 of the live record, or 1 for a fresh id).
function stampInput(ctx, app, id, r, live) {
  const seq = nextCurrNo(ctx.store, app, id, live);
  r.INPUTTER = `${seq}_${ctx.user.id}_BROWSERTC`;
  r['DATE.TIME'] = dateTime(nowOf(ctx));
  r['CO.CODE'] = ctx.company?.id;
  r['DEPT.CODE'] = '1';
  delete r.AUTHORISER;
  return seq;
}

const inputterParts = (rec) => /^(\d+)_(.*)_BROWSERTC$/.exec(String(rec?.INPUTTER ?? '')) ?? [];

function applyFieldDefaults(appDef, record) {
  const r = { ...record };
  for (const [name, fd] of appDef.fields) {
    if (fd.default !== undefined && r[name] === undefined) r[name] = fd.default;
  }
  return r;
}

// The hooks behind a hot-field refresh and every commit/validate, in order: normalise (input
// shorthands, e.g. a tenor typed into a date), defaults, derive. A hook returning undefined
// leaves the record unchanged.
export function refresh(ctx, appDef, record) {
  const hctx = hookCtx(ctx, appDef);
  let r = { ...record };
  const n = appDef.hooks?.normalise?.(r, hctx);
  if (n !== undefined) r = n;
  const d = appDef.hooks?.defaults?.(r, hctx);
  if (d !== undefined) r = d;
  const v = appDef.hooks?.derive?.(r, hctx);
  if (v !== undefined) r = v;
  return r;
}

export function openRecord(ctx, appDef, fn, id, { newId = false } = {}) {
  fn = String(fn ?? '').toUpperCase();
  if (!OPEN_FUNCTIONS.includes(fn)) throw new T24Error(NOT_ALLOWED);
  guard(ctx, appDef, fn);
  const app = appDef.application;
  const { store } = ctx;

  if (fn === 'I' && (newId || blankId(id))) {
    if (appDef.id?.manual) throw new T24Error('ID REQUIRED');
    const nid = allocateId(store, appDef, ctx.today);
    locks.acquire(app, nid, ctx.user.id, locks.scopeOf(ctx));
    return { id: nid, record: refresh(hookCtx(ctx, appDef, nid), appDef, applyFieldDefaults(appDef, {})), mode: 'INPUT', status: null };
  }
  if (blankId(id)) throw new T24Error('ID REQUIRED');
  id = String(id).trim();
  const nau = store.get(app, 'NAU', id);
  const live = store.get(app, 'LIVE', id);
  const statusOf = (r) => r?.['RECORD.STATUS'] || null;

  switch (fn) {
    case 'I': {
      assertNoPendingReversal(nau);
      assertVersion(appDef, fn, nau, live);
      // A new record under a typed id: the id must fit the app's format (manual ids are free text).
      if (!nau && !live && !appDef.id?.manual && appDef.id?.format && !idMatchesFormat(appDef.id.format, id)) {
        throw new T24Error('INVALID ID');
      }
      // hooks.beforeAmend may refuse amending an authorised record (throws a T24Error).
      if (live && !nau) appDef.hooks?.beforeAmend?.(hookCtx(ctx, appDef, id), live);
      locks.acquire(app, id, ctx.user.id, locks.scopeOf(ctx));
      if (nau) return { id, record: nau, mode: 'INPUT', status: statusOf(nau) };
      if (live) return { id, record: live, mode: 'INPUT', status: null };
      return { id, record: refresh(hookCtx(ctx, appDef, id), appDef, applyFieldDefaults(appDef, {})), mode: 'INPUT', status: null };
    }
    case 'A':
    case 'D': {
      if (!nau) throw new T24Error('RECORD NOT FOUND IN UNAUTHORISED FILE');
      assertVersion(appDef, fn, nau, live);
      locks.acquire(app, id, ctx.user.id, locks.scopeOf(ctx));
      return { id, record: nau, mode: fn === 'A' ? 'AUTHORISE' : 'DELETE', status: statusOf(nau) };
    }
    case 'R': {
      if (!live) throw new T24Error('RECORD NOT FOUND');
      if (nau) throw new T24Error('UNAUTHORISED RECORD EXISTS');
      locks.acquire(app, id, ctx.user.id, locks.scopeOf(ctx));
      return { id, record: live, mode: 'REVERSE', status: null };
    }
    default: { // S, V
      const rec = nau ?? live;
      if (!rec) throw new T24Error('RECORD NOT FOUND');
      return { id, record: rec, mode: 'SEE', status: statusOf(rec) };
    }
  }
}

function prepare(ctx, appDef, id, record) {
  const vctx = hookCtx(ctx, appDef, id);
  const r = normalise(appDef, refresh(vctx, appDef, record), vctx);
  return { r, vctx, ...validate(appDef, r, vctx) };
}

export function validateOnly(ctx, appDef, id, record) {
  const { r, errors, overrides } = prepare(ctx, appDef, id, record);
  return { errors, overrides, record: r };
}

// The text of a message as the user sees it: `<LINK> <TEXT>`, or the text alone.
export const messageText = (m) => (m.link ? `${m.link} ${m.text}` : m.text);

// acceptedOverrides: the override texts the user was shown and accepted. Commit goes ahead only
// when every override it recomputes is among them; otherwise the (new) overrides come back.
export function commit(ctx, appDef, id, record, { acceptedOverrides = [] } = {}) {
  guard(ctx, appDef, 'I');
  id = String(id);
  const app = appDef.application;
  const nau = ctx.store.get(app, 'NAU', id);
  const liveRec = ctx.store.get(app, 'LIVE', id);
  assertNoPendingReversal(nau);
  assertVersion(appDef, 'I', nau, liveRec);
  if (liveRec) appDef.hooks?.beforeAmend?.(hookCtx(ctx, appDef, id), liveRec);
  locks.acquire(app, id, ctx.user.id, locks.scopeOf(ctx));
  const { r, errors, overrides } = prepare(ctx, appDef, id, record);
  const accepted = new Set((Array.isArray(acceptedOverrides) ? acceptedOverrides : []).map(String));
  const unaccepted = overrides.some((o) => !accepted.has(messageText(o)));
  if (errors.length || unaccepted) return { ok: false, errors, overrides, record: r };
  ctx.store.transaction(() => {
    const live = ctx.store.get(app, 'LIVE', id);
    r['CURR.NO'] = stampInput(ctx, app, id, r, live);
    r['RECORD.STATUS'] = 'INAU';
    delete r.OVERRIDE;
    delete r._seniorRequired;
    if (overrides.length) r.OVERRIDE = overrides.map((o) => o.text);
    if (overrides.some((o) => o.senior)) r._seniorRequired = true;
    // onCommit: last change to the record being stored (e.g. allocating a linked record's id)
    ctx.store.put(app, 'NAU', id, appDef.hooks?.onCommit?.(hookCtx(ctx, appDef, id), r) ?? r);
  });
  locks.release(app, id, ctx.user.id, locks.scopeOf(ctx));
  return { ok: true, id, status: 'INAU', message: done(ctx, appDef, id, 'I') };
}

export function hold(ctx, appDef, id, record) {
  guard(ctx, appDef, 'H');
  id = String(id);
  const app = appDef.application;
  const nau = ctx.store.get(app, 'NAU', id);
  const liveRec = ctx.store.get(app, 'LIVE', id);
  assertNoPendingReversal(nau);
  assertVersion(appDef, 'I', nau, liveRec);
  if (liveRec) appDef.hooks?.beforeAmend?.(hookCtx(ctx, appDef, id), liveRec);
  locks.acquire(app, id, ctx.user.id, locks.scopeOf(ctx));
  const r = normalise(appDef, record, hookCtx(ctx, appDef, id));
  ctx.store.transaction(() => {
    const live = ctx.store.get(app, 'LIVE', id);
    r['CURR.NO'] = stampInput(ctx, app, id, r, live);
    r['RECORD.STATUS'] = 'IHLD';
    delete r.OVERRIDE;
    delete r._seniorRequired;
    ctx.store.put(app, 'NAU', id, r);
  });
  locks.release(app, id, ctx.user.id, locks.scopeOf(ctx));
  return { ok: true, id, status: 'IHLD', message: done(ctx, appDef, id, 'I') };
}

export function authorise(ctx, appDef, id) {
  guard(ctx, appDef, 'A');
  id = String(id);
  const app = appDef.application;
  const { store } = ctx;
  const nau = store.get(app, 'NAU', id);
  if (!nau) throw new T24Error('RECORD NOT FOUND IN UNAUTHORISED FILE');
  const liveRec = store.get(app, 'LIVE', id);
  assertVersion(appDef, 'A', nau, liveRec);
  // An amendment entered before something came to refer to the LIVE record is checked again here.
  if (liveRec && nau['RECORD.STATUS'] !== 'RNAU') appDef.hooks?.beforeAmend?.(hookCtx(ctx, appDef, id), liveRec);
  locks.acquire(app, id, ctx.user.id, locks.scopeOf(ctx));

  const [, seq, lastInputter] = inputterParts(nau);
  if (lastInputter === ctx.user.id && !ctx.fault?.('F3', appDef)) { // F3: planted bug lets the inputter self-authorise
    return { ok: false, errors: [msg('EB.RTN.SAME.NAME.AUTHORISER/INPUTTER')] };
  }
  if (nau['RECORD.STATUS'] === 'IHLD') return { ok: false, errors: [msg('RECORD ON HOLD - CANNOT AUTHORISE')] };
  if (nau._seniorRequired && ctx.user.role !== 'SENIOR') {
    return { ok: false, errors: [msg('OVERRIDE REQUIRES SENIOR AUTHORISER')] };
  }

  const authoriser = `${seq ?? nau['CURR.NO'] ?? 1}_${ctx.user.id}_BROWSERTC`;
  store.transaction(() => {
    const live = store.get(app, 'LIVE', id);
    let result;
    const reversal = nau['RECORD.STATUS'] === 'RNAU';
    if (reversal) {
      if (!live) throw new T24Error('RECORD NOT FOUND');
      result = { ...nau, 'RECORD.STATUS': 'REVE', AUTHORISER: authoriser };
      delete result._seniorRequired;
      store.put(app, 'HIS', `${id};${live['CURR.NO']}`, result);
      store.remove(app, 'LIVE', id);
    } else {
      if (live) store.put(app, 'HIS', `${id};${live['CURR.NO']}`, live);
      result = { ...nau, AUTHORISER: authoriser };
      delete result['RECORD.STATUS'];
      delete result._seniorRequired;
      store.put(app, 'LIVE', id, result);
    }
    store.remove(app, 'NAU', id);
    // afterAuthorise is for approving records (e.g. creating linked records), never for reversals
    if (!reversal) appDef.hooks?.afterAuthorise?.(hookCtx(ctx, appDef, id), result);
  });
  locks.release(app, id, ctx.user.id, locks.scopeOf(ctx));
  return { ok: true, id, message: done(ctx, appDef, id, 'A') };
}

export function deleteUnauth(ctx, appDef, id) {
  guard(ctx, appDef, 'D');
  id = String(id);
  const app = appDef.application;
  const nau = ctx.store.get(app, 'NAU', id);
  if (!nau) throw new T24Error('RECORD NOT FOUND IN UNAUTHORISED FILE');
  assertVersion(appDef, 'D', nau, ctx.store.get(app, 'LIVE', id));
  locks.acquire(app, id, ctx.user.id, locks.scopeOf(ctx));
  ctx.store.transaction(() => ctx.store.remove(app, 'NAU', id));
  locks.release(app, id, ctx.user.id, locks.scopeOf(ctx));
  return { ok: true, id, message: done(ctx, appDef, id, 'D') };
}

export function reverse(ctx, appDef, id) {
  guard(ctx, appDef, 'R');
  id = String(id);
  const app = appDef.application;
  const { store } = ctx;
  const live = store.get(app, 'LIVE', id);
  if (!live) throw new T24Error('RECORD NOT FOUND');
  if (store.get(app, 'NAU', id)) throw new T24Error('UNAUTHORISED RECORD EXISTS');
  locks.acquire(app, id, ctx.user.id, locks.scopeOf(ctx));
  store.transaction(() => {
    const r = { ...live };
    stampInput(ctx, app, id, r, live); // CURR.NO stays that of the LIVE record being reversed
    r['RECORD.STATUS'] = 'RNAU';
    delete r._seniorRequired;
    store.put(app, 'NAU', id, r);
  });
  locks.release(app, id, ctx.user.id, locks.scopeOf(ctx));
  return { ok: true, id, status: 'RNAU', message: done(ctx, appDef, id, 'R') };
}

// System-driven update of a LIVE record (e.g. from an afterAuthorise hook): history keeps the old
// version, LIVE gets the changes with CURR.NO + 1. Call inside the caller's store.transaction.
export function systemUpdate(ctx, application, id, changes, { inputter, authoriser }) {
  const { store } = ctx;
  const live = store.get(application, 'LIVE', id);
  if (!live) throw new T24Error('RECORD NOT FOUND');
  const curr = Number(live['CURR.NO']) || 0; // a record without CURR.NO is taken as version 1
  store.put(application, 'HIS', `${id};${curr || 1}`, live);
  const next = {
    ...live, ...changes,
    'CURR.NO': String((curr || 1) + 1),
    INPUTTER: inputter, AUTHORISER: authoriser,
    'DATE.TIME': dateTime(nowOf(ctx)),
  };
  store.put(application, 'LIVE', id, next);
  return next;
}
