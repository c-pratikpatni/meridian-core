// Command, toolbar-action and enquiry orchestration for the main frame: turns a parsed command,
// a posted contract form or an enquiry request into a page. Routes (routes.js) stay thin.
import { renderMenuList, findMenu } from './render/frames.js';
import { renderContract, renderIdPrompt, mergeForm, modeOf } from './render/contract.js';
import { renderMessagePage } from './render/messages.js';
import { renderSelection, renderResults, renderLookup } from './render/enquiry.js';
import { release as releaseLock, scopeOf } from '../engine/locks.js';
import { T24Error } from '../engine/errors.js';
import { canPerform } from '../engine/roles.js';
import { runEnquiry, runSections, appDefOf } from '../engine/enquiry.js';
import {
  openRecord, refresh, validateOnly, commit, hold, authorise, deleteUnauth, reverse,
} from '../engine/lifecycle.js';

const INVALID_COMMAND = 'INVALID APPLICATION/COMMAND';
const COS_PLACEHOLDER = 'COMPOSITE SCREEN NOT YET AVAILABLE';
const INVALID_ENQUIRY = 'INVALID ENQUIRY';
const NO_ENQUIRY = 'NO ENQUIRY DEFINED';
export const one = (v) => String((Array.isArray(v) ? v.at(-1) : v) ?? '');
const appDefFor = (release, app, version) =>
  (app ? release.apps.get(version ? `${app},${version}` : app) ?? null : null);

// The field behind a posted input name (fieldName:F, fieldName:F:mv[:sv], radio:<tab>:F[:mv]).
function hotFieldOf(appDef, name) {
  const m = /^(?:fieldName|radio:[^:]*):([^:]+)/.exec(name);
  const f = m?.[1].toUpperCase();
  return f && appDef.fields.has(f) ? f : null;
}

// Display fields with a default (e.g. a deal date) for a record that is not stored yet.
function displayDefaults(appDef) {
  const r = {};
  for (const fd of appDef.fields.values()) if (fd.type === 'display' && fd.default !== undefined) r[fd.name] = fd.default;
  return r;
}

const screens = (req) => {
  const { ctx } = req;
  const common = { R: req.R, base: req.base, company: ctx.company };
  return {
    message: (opts) => renderMessagePage({ base: req.base, ...opts }),
    invalid: (text = INVALID_COMMAND) => renderMessagePage({ base: req.base, errors: [{ text }] }),
    prompt: (appDef, opts = {}) => renderIdPrompt({ ...common, release: ctx.release, appDef, ...opts }),
    contract(appDef, id, record, mode, opts = {}) {
      const { store, release } = ctx;
      const nau = store.get(appDef.application, 'NAU', id);
      const hctx = { ...ctx, appDef, recordId: String(id) };
      return renderContract({
        ...common, appDef, release, store, user: ctx.user, id, record, mode,
        status: nau?.['RECORD.STATUS'] ?? null,
        hasNau: Boolean(nau),
        hasLive: Boolean(store.get(appDef.application, 'LIVE', id)),
        sidePanel: appDef.hooks?.sidePanel?.(record, hctx) ?? null,
        hookCtx: hctx,
        ...opts,
      });
    },
  };
};

// Runs a parsed command for the main frame and returns the page.
export function runCommand(req, cmd) {
  const { ctx } = req;
  const view = screens(req);
  switch (cmd.type) {
    case 'ENQ':
      return showEnquiry(req, cmd.name, {
        criteria: cmd.criteria,
        mode: cmd.last ? 'last' : cmd.none || cmd.criteria.length ? 'run' : 'auto',
      });
    case 'COS':
      return view.message({ notice: COS_PLACEHOLDER });
    case 'MENU': {
      const item = findMenu(ctx.release.menus, cmd.name);
      return item ? view.message({ body: renderMenuList({ R: req.R, item }) }) : view.invalid();
    }
    case 'APP':
      break;
    default:
      return view.invalid(cmd.text);
  }
  const appDef = appDefFor(ctx.release, cmd.app, cmd.version);
  if (!appDef) return view.invalid();
  // E = the application's unauthorised list, L = its live list.
  if (cmd.fn === 'E' || cmd.fn === 'L') {
    const name = appDef.enquiries?.[cmd.fn] ?? `${appDef.application}.${cmd.fn === 'E' ? 'UNAUTH' : 'LIST'}`;
    return ctx.release.enquiries.has(name) ? showEnquiry(req, name, { mode: 'run' }) : view.invalid(NO_ENQUIRY);
  }
  if (!cmd.id && !cmd.newId) return view.prompt(appDef);
  try {
    const o = openRecord(ctx, appDef, cmd.fn, cmd.id, { newId: cmd.newId });
    return view.contract(appDef, o.id, o.record, o.mode);
  } catch (e) {
    if (!(e instanceof T24Error)) throw e;
    return view.prompt(appDef, { errors: [{ text: e.message }], id: cmd.id ?? '' });
  }
}

// Handles one toolbar action posted from the contract screen and returns the page.
export function runAction(req) {
  const { ctx } = req;
  const { store } = ctx;
  const view = screens(req);
  const b = req.body ?? {};
  const appDef = appDefFor(ctx.release, one(b.application).toUpperCase(), one(b.version).replace(/^,/, '').toUpperCase() || null);
  if (!appDef) return view.invalid();
  const id = one(b.transactionId).trim();
  if (!id) return view.prompt(appDef);
  const app = appDef.application;
  // `function` comes from the client: the screen mode is clamped to the user's role, so e.g. an
  // inputter posting function=A gets a See screen, never Authorise (or Input without I).
  const fn = one(b.function).toUpperCase();
  const fnMode = modeOf(fn);
  const mode = fnMode !== 'SEE' && !canPerform(ctx.user, fn) ? 'SEE' : fnMode;
  const action = one(b.action).toUpperCase();
  const activeTab = one(b.activeTab);
  const stored = () => store.get(app, 'NAU', id) ?? store.get(app, 'LIVE', id);
  // The form is the source of truth for editable fields; display, audit and secret fields come
  // from the stored record (or defaults) and are recomputed by the engine. `_` keys are dropped.
  const posted = () => mergeForm(appDef, stored() ?? displayDefaults(appDef), b);
  const done = (r) => view.prompt(appDef, { message: r.message });
  const again = (record, opts = {}) => view.contract(appDef, id, record, mode, { activeTab, ...opts });

  try {
    switch (action) {
      case 'RETURN':
        releaseLock(app, id, ctx.user.id, scopeOf(ctx));
        return view.prompt(appDef);
      case 'REFRESH': {
        // hotField names the input whose change fired the refresh; it reaches the hooks as
        // ctx.changedField and is never stored in the record.
        const changedField = hotFieldOf(appDef, one(b.hotField));
        return again(mode === 'INPUT' ? refresh({ ...ctx, recordId: id, changedField }, appDef, posted()) : stored() ?? {});
      }
      case 'VALIDATE': {
        const r = validateOnly(ctx, appDef, id, posted());
        return again(r.record, { errors: r.errors, overrides: r.overrides });
      }
      case 'COMMIT': {
        // Accept Overrides posts the override texts that were on screen; only those are accepted.
        const acceptedOverrides = one(b.acceptOverrides) === 'Y' ? [b.acceptedOverride ?? []].flat().map(String) : [];
        const r = commit(ctx, appDef, id, posted(), { acceptedOverrides });
        return r.ok ? done(r) : again(r.record, { errors: r.errors, overrides: r.overrides });
      }
      case 'HOLD':
        return done(hold(ctx, appDef, id, posted()));
      case 'AUTHORISE': {
        const r = authorise(ctx, appDef, id);
        return r.ok ? done(r) : again(stored() ?? {}, { errors: r.errors });
      }
      case 'DELETE':
        return done(deleteUnauth(ctx, appDef, id));
      case 'REVERSE':
        return done(reverse(ctx, appDef, id));
      default:
        return again(mode === 'INPUT' ? posted() : stored() ?? {});
    }
  } catch (e) {
    if (!(e instanceof T24Error)) throw e;
    const errors = [{ text: e.message }];
    if (mode === 'INPUT' && ['COMMIT', 'HOLD', 'VALIDATE', 'REFRESH'].includes(action)) return again(posted(), { errors });
    const rec = stored();
    return rec ? again(rec, { errors }) : view.prompt(appDef, { errors, id });
  }
}

// ---------- enquiries ----------
const MAX_CRITERIA = 50;

/** Criteria from /enquiry query parameters field<n>, op<n> (or operand<n>) and value<n>; blanks skipped. */
export function criteriaFromQuery(q = {}) {
  const out = [];
  for (let n = 1; n <= MAX_CRITERIA; n++) {
    const field = one(q[`field${n}`]).trim().toUpperCase();
    const value = one(q[`value${n}`]).trim();
    if (!field || !value) continue;
    const op = one(q[`op${n}`] ?? q[`operand${n}`]).trim().toUpperCase() || 'EQ';
    out.push({ field, op, value });
  }
  return out;
}

/**
 * Shows enquiry `name`. mode: 'select' (selection screen), 'run' (results), 'last' (results with
 * the criteria last used for this enquiry in this session), 'auto' (selection screen when there are
 * no criteria and the enquiry has selection fields, else results). Results save their criteria
 * as the session's LAST for the enquiry.
 */
export function showEnquiry(req, name, { criteria = [], mode = 'auto', page = 1 } = {}) {
  const { ctx } = req;
  const view = screens(req);
  const enqDef = ctx.release.enquiries.get(String(name).toUpperCase());
  const appDef = enqDef && appDefOf(ctx.release, enqDef.application);
  if (!appDef) return view.invalid(INVALID_ENQUIRY);
  const last = (req.session.enqLast ??= {});
  if (mode === 'last') criteria = last[enqDef.name] ?? [];
  const common = { R: req.R, base: req.base, enqDef, appDef, criteria };
  const select = (errors = []) => renderSelection({ ...common, errors });
  if (mode === 'select' || (mode === 'auto' && !criteria.length && enqDef.selection.length)) return select();
  try {
    const result = runEnquiry(ctx, enqDef, criteria, { page });
    last[enqDef.name] = criteria;
    const sections = runSections(ctx, enqDef, result.rows.map((r) => r.id));
    return renderResults({ ...common, result, sections });
  } catch (e) {
    if (!(e instanceof T24Error)) throw e;
    const errors = [{ text: e.message }];
    return enqDef.selection.length ? select(errors) : view.invalid(e.message);
  }
}

/** The /enquiry request: name, criteria, page, and run/none/sel/last flags. */
export function enquiryRequest(req) {
  const q = req.query;
  const criteria = criteriaFromQuery(q);
  const flag = (k) => one(q[k]).toUpperCase() === 'Y';
  let mode = 'auto';
  if (flag('sel')) mode = 'select';
  else if (flag('last')) mode = 'last';
  else if (flag('run') || flag('none') || criteria.length) mode = 'run';
  return showEnquiry(req, one(q.name).trim(), { criteria, mode, page: Number(one(q.page)) || 1 });
}

/**
 * The lookup popup for `app`: every LIVE id with the application's enrichment field, narrowed by
 * wfield EQ wvalue (a field's lookupWhere) and a case-insensitive filter on either column. Never
 * touches record locks (the opener may hold one).
 */
export function lookupPage(req) {
  const { ctx } = req;
  const view = screens(req);
  const appDef = appDefOf(ctx.release, one(req.query.app).trim().toUpperCase());
  if (!appDef) return view.invalid();
  const ef = appDef.enrichmentField;
  const columns = [{ field: '@ID', label: 'ID' }];
  if (ef && !appDef.fields.get(ef)?.secret) columns.push({ field: ef, label: appDef.fields.get(ef)?.label ?? ef });
  const enqDef = { name: `${appDef.application}.LOOKUP`, application: appDef.application, file: 'LIVE', columns };
  const wfield = one(req.query.wfield).trim().toUpperCase();
  const wvalue = one(req.query.wvalue).trim();
  const where = wfield && wvalue ? { field: wfield, value: wvalue } : null;
  let all;
  try {
    all = runEnquiry(ctx, enqDef, where ? [{ ...where, op: 'EQ' }] : [], { pageSize: Number.MAX_SAFE_INTEGER });
  } catch (e) {
    if (!(e instanceof T24Error)) throw e;
    return view.invalid(e.message);
  }
  const filter = one(req.query.filter).trim();
  const f = filter.toUpperCase();
  const rows = f ? all.rows.filter((r) => r.cells.some((c) => c.toUpperCase().includes(f))) : all.rows;
  const result = { ...all, rows, total: rows.length, pageSize: Math.max(rows.length, 1) };
  return renderLookup({ R: req.R, base: req.base, appDef, target: one(req.query.target), filter, where, columns, result });
}
