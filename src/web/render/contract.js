// The generic contract (record) screen: one renderer for every application's
// input / authorise / see / delete / reverse screen, plus the empty ID prompt.
import { h, page } from '../html.js';
import { displayDate, parseT24Date } from '../../engine/dates.js';
import { canPerform } from '../../engine/roles.js';
import { renderMessages } from './messages.js';

const blank = (v) => v === undefined || v === null || String(v).trim() === '';
const last = (v) => (Array.isArray(v) ? v.at(-1) : v);

const MODE_OF_FN = { I: 'INPUT', A: 'AUTHORISE', S: 'SEE', V: 'SEE', D: 'DELETE', R: 'REVERSE' };
const FN_OF_MODE = { INPUT: 'I', AUTHORISE: 'A', SEE: 'S', DELETE: 'D', REVERSE: 'R' };
export const modeOf = (fn) => MODE_OF_FN[String(fn ?? '').toUpperCase()] ?? 'SEE';

// [action, icon, exact alt/title] in toolbar order.
const TOOLBAR = [
  ['COMMIT', 'commit', 'Commit the deal'],
  ['VALIDATE', 'validate', 'Validate a deal'],
  ['HOLD', 'hold', 'Hold'],
  ['DELETE', 'delete', 'Deletes a Deal'],
  ['AUTHORISE', 'authorise', 'Authorises a deal'],
  ['REVERSE', 'reverse', 'Reverse'],
  ['RETURN', 'return', 'Return to application screen'],
];

/** Every toolbar action with the alt/title text a release shows for it, in toolbar order. */
export const toolbarTexts = (release) => TOOLBAR.map(([action, , dflt]) => [action, release?.toolbar?.[action] ?? dflt]);

// Which toolbar actions are live. mode: INPUT|AUTHORISE|SEE|DELETE|REVERSE|PROMPT.
export function toolbarState(mode, { hasNau = false, hasLive = false, user } = {}) {
  const s = Object.fromEntries(TOOLBAR.map(([a]) => [a, false]));
  switch (mode) {
    case 'INPUT':
      s.COMMIT = s.VALIDATE = s.HOLD = s.RETURN = true;
      s.DELETE = hasNau && canPerform(user, 'D');
      break;
    case 'AUTHORISE':
      s.AUTHORISE = s.RETURN = true;
      s.DELETE = canPerform(user, 'D');
      break;
    case 'SEE':
      s.RETURN = true;
      s.REVERSE = hasLive && !hasNau && canPerform(user, 'R');
      break;
    case 'DELETE':
      s.DELETE = s.RETURN = true;
      break;
    case 'REVERSE':
      s.REVERSE = s.RETURN = true;
      break;
    default: // PROMPT: nothing to act on yet
  }
  return s;
}

// ---------- form → record ----------
const FIELD_RE = /^fieldName:([^:]+)(?::(\d+))?(?::(\d+))?$/;
const RADIO_RE = /^radio:[^:]*:([^:]+)(?::(\d+))?$/;

const MAX_INDEX = 999;
// A multi-value or sub-value index from a field name: 1..999, else null (the key is ignored).
const index = (d) => {
  if (d === undefined) return 1;
  const n = Number(d);
  return Number.isInteger(n) && n >= 1 && n <= MAX_INDEX ? n : null;
};
// Sparse {index → value} map → dense array in index order (holes are dropped).
const dense = (map) => [...map.keys()].sort((a, b) => a - b).map((k) => map.get(k));

// Posted form → record: every editable field is present (blank when not posted); display, audit,
// secret and unknown fields are never taken from the form. mv/sv indices outside 1..999 are
// ignored, and gaps are closed (`:1` and `:3` give two values).
export function parseForm(appDef, body = {}) {
  const out = {};
  const multis = new Map(); // field → Map(mv → string | Map(sv → string))
  const editable = (fd) => fd && fd.type !== 'display' && !fd.secret;
  for (const fd of appDef.fields.values()) if (editable(fd)) out[fd.name] = fd.multi ? [] : '';
  for (const [key, raw] of Object.entries(body)) {
    const m = FIELD_RE.exec(key) ?? RADIO_RE.exec(key);
    if (!m) continue;
    const fd = appDef.fields.get(m[1]);
    if (!editable(fd)) continue;
    const mv = index(m[2]);
    const sv = m[3] === undefined ? undefined : index(m[3]);
    if (mv === null || sv === null) continue;
    const v = String(last(raw) ?? '');
    if (!fd.multi) { out[fd.name] = v; continue; }
    if (!multis.has(fd.name)) multis.set(fd.name, new Map());
    const mvs = multis.get(fd.name);
    if (sv === undefined) { mvs.set(mv, v); continue; }
    const cur = mvs.get(mv);
    const svs = cur instanceof Map ? cur : new Map(cur === undefined ? [] : [[1, cur]]);
    svs.set(sv, v);
    mvs.set(mv, svs);
  }
  for (const [name, mvs] of multis) {
    out[name] = dense(mvs).map((x) => {
      if (!(x instanceof Map)) return x;
      const svs = dense(x);
      return svs.length === 1 ? svs[0] : svs;
    });
  }
  return out;
}

// Underscore keys are transient (engine-owned `_seniorRequired` is recomputed by commit anyway);
// none may travel from a form or a stored record into the next save.
const withoutTransient = (rec) => Object.fromEntries(Object.entries(rec ?? {}).filter(([k]) => !k.startsWith('_')));

// The record to save/validate: stored (or default) values for display, audit and secret fields,
// the posted form for every editable field.
export function mergeForm(appDef, stored, body) {
  return withoutTransient({ ...stored, ...parseForm(appDef, withoutTransient(body)) });
}

// ---------- helpers ----------
// The AppDef for a lookup target: the plain application if defined, else any version of it.
export function appFor(release, name) {
  const direct = release?.apps?.get(name);
  if (direct) return direct;
  for (const a of release?.apps?.values() ?? []) if (a.application === name) return a;
  return null;
}

const optionValue = (o) => String(o ?? '');
// "1 Debit block" → description "Debit block"; plain codes have no description.
const optionDesc = (o) => { const m = /^\S+\s+(.+)$/.exec(String(o ?? '')); return m ? m[1] : ''; };
const asDate = (v) => { const d = parseT24Date(v); return d ? displayDate(d) : null; };

function enrichment(fd, v, env, mvIndex) {
  const custom = env.hookEnrichment?.[fd.name];
  if (custom !== undefined && custom !== null) return String(Array.isArray(custom) ? custom[mvIndex] ?? '' : custom);
  if (blank(v) || Array.isArray(v)) return '';
  if (fd.lookup) {
    const target = appFor(env.release, fd.lookup);
    const rec = env.store?.get(target?.application ?? fd.lookup, 'LIVE', String(v).trim().toUpperCase());
    const ef = target?.enrichmentField;
    if (!rec || !ef) return '';
    const val = rec[ef];
    return String((Array.isArray(val) ? val[0] : val) ?? '');
  }
  // A display field with `format: date` keeps its raw YYYYMMDD value and shows the date here.
  if (fd.type === 'date' || fd.format === 'date') return asDate(v) ?? '';
  if (fd.type === 'select' || fd.type === 'radio') {
    const opt = (fd.options ?? []).find((o) => optionValue(o) === String(v));
    if (opt === undefined) return '';
    // optionLabels {code: description} (code-only options) wins over a "code description" option.
    const label = fd.optionLabels?.[optionValue(opt)];
    return label !== undefined && label !== null ? String(label) : optionDesc(opt);
  }
  return '';
}

const shown = (fd, v) => (fd.type === 'date' && !blank(v) ? asDate(v) ?? v : v);
const icon = (env, name, alt, extra = '') =>
  `<img src="${h(env.base)}/static/icons/${name}.svg" alt="${h(alt)}" title="${h(alt)}"${extra}>`;

// where ({field, value}, a field's lookupWhere) narrows the popup to rows with field EQ value.
function lookupUrl(env, app, target, dropdown = false, where = null) {
  return `${env.R}/lookup?app=${encodeURIComponent(app)}&target=${encodeURIComponent(target)}${dropdown ? '&dropdown=Y' : ''}`
    + (where ? `&wfield=${encodeURIComponent(where.field)}&wvalue=${encodeURIComponent(where.value)}` : '');
}

function lookupIcons(env, app, target, where = null) {
  return `<a class="lkp" href="${h(lookupUrl(env, app, target, true, where))}" target="lookup" onclick="return openLookup(this.href)">${icon(env, 'dropdown', 'Dropdown list')}</a>`
    + `<a class="lkp" href="${h(lookupUrl(env, app, target, false, where))}" target="lookup" onclick="return openLookup(this.href)">${icon(env, 'lookup', 'Lookup')}</a>`;
}

// One input control for a single (mv, sv) value. No maxlength attribute: like T24, over-long
// input reaches the server and comes back as TOO MANY CHARACTERS. `acc` is the control's
// accessible name (the field label, plus .mv/.sv numbers), so it can be found by its label.
function control(fd, id, v, env, acc) {
  const value = blank(v) ? '' : String(v);
  const common = ` id="${h(id)}" name="${h(id)}"`;
  const radioAttrs = ` tabname="${h(env.tabId)}"${fd.hot ? ' hot="Y"' : ''}`;
  const attrs = `${radioAttrs} aria-label="${h(acc)}"`;
  switch (fd.type) {
    case 'select': {
      const opts = (fd.options ?? []).filter((o) => !blank(o)).map(optionValue);
      if (value && !opts.includes(value)) opts.unshift(value); // keep an invalid posted value visible
      return `<select${common}${attrs}><option value=""></option>${opts.map((o) =>
        `<option value="${h(o)}"${o === value ? ' selected' : ''}>${h(o)}</option>`).join('')}</select>`;
    }
    case 'radio': {
      const name = id.replace(/^fieldName:/, `radio:${env.tabId}:`);
      const opts = ['', ...(fd.options ?? []).filter((o) => !blank(o)).map(optionValue)];
      return `<span class="radios" role="radiogroup" aria-label="${h(acc)}">${opts.map((o, i) => {
        const rid = `${name}:${i}`;
        // optionDisplay {code: label} changes the label only (e.g. CC shown as "Cc"); the value stays the code.
        const label = o === '' ? '[None]' : fd.optionDisplay?.[o] ?? o;
        return `<input type="radio" name="${h(name)}" value="${h(o)}"${o === value ? ' checked' : ''} id="${h(rid)}"${radioAttrs}>`
          + `<label for="${h(rid)}"${o === '' ? ' class="none"' : ''}>${h(label)}</label>`;
      }).join(' ')}</span>`;
    }
    case 'date':
      return `<input type="text" class="date"${common} value="${h(shown(fd, value))}" size="12"${attrs}>`
        + icon(env, 'calendar', 'Calendar', ` class="calendar" data-target="${h(id)}"`);
    case 'lookup':
      return `<input type="text" class="lookup"${common} value="${h(value)}" size="${fd.maxLength ? Math.min(fd.maxLength + 1, 35) : 16}"${attrs}>`
        + lookupIcons(env, fd.lookup, id, fd.lookupWhere);
    default: {
      const size = Math.min(Math.max((fd.maxLength ?? 35) + 1, 6), 40);
      const cls = fd.type === 'amount' || fd.type === 'number' ? ' class="num"' : '';
      return `<input type="text"${cls}${common} value="${h(value)}" size="${size}"${attrs}>`;
    }
  }
}

function readOnly(fd, id, v) {
  const text = Array.isArray(v) ? v.filter((x) => !blank(x)).join(' / ') : shown(fd, v);
  return `<span class="ro" id="${h(id)}">${h(text ?? '')}</span>`;
}

function fieldRows(fd, value, env) {
  const editable = env.mode === 'INPUT' && fd.type !== 'display';
  const values = fd.multi ? (Array.isArray(value) ? value : blank(value) ? [] : [value]) : [value];
  if (!values.length) values.push('');
  const errCls = env.errorFields.has(fd.name) ? ' class="err"' : '';
  const flags = `${fd.mandatory && fd.type !== 'display' ? '<span class="mand">★</span>' : ''}${fd.hot ? '<span class="hot" title="Hot field"></span>' : ''}`;
  return values.map((v, i) => {
    const n = i + 1;
    const suffix = fd.multi && n > 1 ? `:${n}` : '';
    const caption = fd.labelIndex && fd.multi ? `${fd.label}.${n}` : n === 1 ? fd.label : '';
    const base = fd.multi ? `fieldName:${fd.name}:${n}` : `fieldName:${fd.name}`;
    // Accessible name: "Label", "Label.2" for multi-values, "Label.1.2" for sub-values (t24.js renumbers it).
    const acc = fd.multi ? `${fd.label}.${n}` : fd.label;
    let cell;
    if (!editable) {
      cell = readOnly(fd, base, v);
    } else if (fd.sub) {
      const svs = Array.isArray(v) ? (v.length ? v : ['']) : [v];
      cell = svs.map((sv, j) => `<div class="sv" data-sv="${j + 1}">${control(fd, `${base}:${j + 1}`, sv, env, `${acc}.${j + 1}`)}</div>`).join('')
        + icon(env, 'expand', 'Expand Sub Value', ' class="mvop" data-op="sv"');
    } else {
      cell = control(fd, base, v, env, acc);
    }
    if (editable && fd.multi) {
      cell += icon(env, 'plus', 'Expand Multi Value', ' class="mvop" data-op="add"')
        + icon(env, 'minus', 'Delete Multi Value', ` class="mvop${values.length > 1 ? '' : ' hidden'}" data-op="del"`);
    }
    const enri = enrichment(fd, v, env, i);
    const mvAttr = fd.multi ? ` data-mv="${n}"` : '';
    return `<tr class="fieldRow" data-field="${h(fd.name)}"${mvAttr}>`
      + `<td class="cap"><span id="fieldCaption:${h(fd.name)}${suffix}"${errCls}${fd.multi ? ` data-label="${h(fd.label)}" data-index="${fd.labelIndex ? 'Y' : 'N'}"` : ''}>${h(caption)}</span></td>`
      + `<td class="flags">${flags}</td>`
      + `<td class="val">${cell}</td>`
      + `<td class="enrich"><span id="enri_${h(fd.name)}${suffix}" class="enri">${h(enri)}</span></td></tr>`;
  }).join('');
}

function renderToolbar(env, state) {
  const imgs = TOOLBAR.map(([action, name, dflt]) => {
    const alt = env.release?.toolbar?.[action] ?? dflt;
    if (!state[action]) return `<img src="${h(env.base)}/static/icons/${name}.svg" class="disabled" alt="${h(alt)}" title="${h(alt)}">`;
    return `<a href="javascript:doAction('${action}')"><img src="${h(env.base)}/static/icons/${name}.svg" alt="${h(alt)}" title="${h(alt)}"></a>`;
  }).join('');
  return `<table id="goButton" class="toolbar"><tr>
<td class="tbIcons">${imgs}</td>
<td class="tbMore"><select id="moreActions" title="More Actions">
  <option value="">More Actions ...</option>
  <optgroup label="More Actions"><option value="COPY">Copy</option><option value="PASTE">Paste</option></optgroup>
  <optgroup label="List and Search"><option value="LIVE">Live list</option><option value="UNAUTH">Unauth list</option><option value="HISTORY">History</option></optgroup>
  <optgroup label="Context"><option value="AUDIT">Audit</option></optgroup>
</select><a href="javascript:moreActions()">${icon(env, 'more', 'Go')}</a><a href="javascript:showHelp()" class="help">${icon(env, 'help', 'Help')}</a>
<span id="moreMsg" class="err"></span></td>
</tr></table>`;
}

export const ILLUSTRATIVE_TEXT = 'Illustrative screen — modelled on standard T24 Arrangement Architecture, not on a Bank ABC walkthrough.';
// The banner text for an app or enquiry: illustrativeBasis replaces "Arrangement Architecture".
export const illustrativeText = (def) =>
  `Illustrative screen — modelled on standard T24 ${def.illustrativeBasis ?? 'Arrangement Architecture'}, not on a Bank ABC walkthrough.`;
export const illustrativeBanner = (def) => (def?.illustrative ? `<div class="illustrative">${h(illustrativeText(def))}</div>` : '');

// The ID box keeps the opened id in data-original; on the prompt it may be pre-filled (after an error).
function titleLine(env, { title, id, company, prompt = false, boxValue = '' }) {
  const text = prompt ? `${title} (${company.name})` : `${title} ${id} (${company.name})`;
  const idApp = env.appDef.application;
  return `<div id="titleLine"><span class="iddisplay">${h(text)}</span>
<span class="idbox"><input type="text" id="transactionId" name="transactionId" aria-label="Transaction ID" value="${h(prompt ? boxValue : id)}" data-original="${h(prompt ? '' : id)}" size="20" autocomplete="off">${lookupIcons(env, idApp, 'transactionId')}<a href="javascript:newDeal()" class="newdeal">${icon(env, 'new', 'New Deal')}</a></span>${
  env.status ? ` <span class="recstatus" title="Record status">${h(env.status)}</span>` : ''}${
  prompt ? ' <button type="submit" class="btn" name="fn" value="I">Edit</button> <button type="submit" class="btn" name="fn" value="S">View</button>' : ''}
</div>${illustrativeBanner(env.appDef) ? `\n${illustrativeBanner(env.appDef)}` : ''}`;
}

function renderSidePanel(sp) {
  if (!sp) return '';
  const cols = sp.columns ?? [];
  const rows = sp.rows ?? [];
  return `<table id="sidePanel" class="sidePanel">
<tr><th colspan="${Math.max(cols.length, 1)}" class="enqtitle">${h(sp.title ?? '')}</th></tr>
<tr>${cols.map((c) => `<th>${h(c)}</th>`).join('')}</tr>
${rows.length ? rows.map((r) => `<tr>${(Array.isArray(r) ? r : cols.map((c) => r[c])).map((c) => `<td>${h(c ?? '')}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${Math.max(cols.length, 1)}" class="enri">No records</td></tr>`}
</table>`;
}

const formAttrs = (env, appDef) => ` data-r="${h(env.R)}" data-app="${h(appDef.key ?? appDef.application)}" data-manual="${appDef.id?.manual ? 'Y' : 'N'}"`;
const scriptTag = (base) => `<script src="${h(base)}/static/t24.js" defer></script>`;

/**
 * renderContract({appDef, release, company, id, record, mode, status, errors, overrides, message,
 *   sidePanel, R, base, store, user, hasNau?, hasLive?, activeTab?}) → html
 * store/release give lookup enrichments; hasNau/hasLive default to a store lookup.
 * hookCtx: when the app's hooks export enrich(record, ctx) → {FIELD: text | text[]}, it is called
 * here at render time and wins over computed enrichment for those fields. Nothing is stored.
 */
export function renderContract(o) {
  const { appDef, company, id, record = {}, mode, errors = [], overrides = [], message = '', sidePanel = null } = o;
  const base = o.base ?? '';
  const app = appDef.application;
  const hasNau = o.hasNau ?? Boolean(o.store?.get(app, 'NAU', id));
  const hasLive = o.hasLive ?? Boolean(o.store?.get(app, 'LIVE', id));
  const errorFields = new Set(errors.map((e) => e.field).filter(Boolean));
  const hookEnrichment = appDef.hooks?.enrich?.(record, o.hookCtx ?? {}) ?? null;
  const env = { ...o, base, mode, errorFields, appDef, record, status: o.status, hookEnrichment };

  const tabIds = appDef.tabs.map((_, i) => `tab${i + 1}`);
  const tabOf = (f) => appDef.fields.get(f)?.tab;
  const errTab = errors.map((e) => tabOf(e.field)).find(Boolean);
  let active = errTab ? tabIds[appDef.tabs.findIndex((t) => t.name === errTab)] : o.activeTab;
  if (!tabIds.includes(active)) active = 'tab1';

  const tabsHead = appDef.tabs.length > 1
    ? `<table id="headtab"><tr>${appDef.tabs.map((t, i) => {
      const tid = tabIds[i];
      return `<td><a class="${tid === active ? 'active-tab' : 'nonactive-tab'}" href="javascript:changetab('${tid}')"><span>${h(t.name)}</span></a></td>`;
    }).join('')}</tr></table>`
    : '';
  const tabsBody = appDef.tabs.map((t, i) => {
    const tabEnv = { ...env, tabId: tabIds[i] };
    // A field with `section: <title>` starts a titled section: a separator row comes before it.
    const rows = t.fields.map((f) => appDef.fields.get(f)).filter((fd) => fd && !fd.secret)
      .map((fd) => (fd.section ? `<tr class="sectionSep"><td colspan="4"><span>${h(fd.section)}</span></td></tr>` : '')
        + fieldRows(fd, record[fd.name], tabEnv)).join('');
    return `<div id="${tabIds[i]}" class="tabContent"${tabIds[i] === active ? '' : ' style="display:none"'}><table class="fields">${rows}</table></div>`;
  }).join('');

  const fn = FN_OF_MODE[mode] ?? 'S';
  const version = appDef.version ? `,${appDef.version}` : '';
  const body = `
<form id="appreq" name="appreq" method="post" action="${h(o.R)}/contract" autocomplete="off" data-mode="${h(mode)}"${formAttrs(env, appDef)}>
<input type="hidden" id="application" name="application" value="${h(app)}">
<input type="hidden" id="version" name="version" value="${h(version)}">
<input type="hidden" id="function" name="function" value="${fn}">
<input type="hidden" id="action" name="action" value="${mode === 'INPUT' ? 'COMMIT' : ''}">
<input type="hidden" id="acceptOverrides" name="acceptOverrides" value="">
<input type="hidden" id="hotField" name="hotField" value="">
<input type="hidden" id="activeTab" name="activeTab" value="${h(active)}">
<div id="toolbarPanel">${renderToolbar(env, toolbarState(mode, { hasNau, hasLive, user: o.user }))}</div>
${titleLine(env, { title: appDef.title, id, company })}
${renderMessages({ errors, overrides, message, base })}
<table class="contractLayout"><tr><td class="formCol">
${tabsHead}
<div id="tabBody">${tabsBody}</div>
</td>${sidePanel ? `<td class="sideCol">${renderSidePanel(sidePanel)}</td>` : ''}</tr></table>
</form>`;
  return page({ title: appDef.title, base, body, head: scriptTag(base), bodyClass: `main contract mode-${mode.toLowerCase()}` });
}

/** The empty ID prompt for an application, with optional messages above it. */
export function renderIdPrompt({ appDef, release, company, R, base = '', errors = [], message = '', id = '' }) {
  const env = { appDef, release, R, base, mode: 'PROMPT' };
  const appKey = appDef.key ?? appDef.application;
  const body = `
<form id="idPrompt" name="idPrompt" method="get" action="${h(R)}/command" autocomplete="off" data-mode="PROMPT"${formAttrs(env, appDef)}>
<input type="hidden" name="app" value="${h(appKey)}">
<div id="toolbarPanel">${renderToolbar(env, toolbarState('PROMPT'))}</div>
${renderMessages({ errors, message, base })}
${titleLine(env, { title: appDef.title, id: '', company, prompt: true, boxValue: id })}
</form>`;
  return page({ title: appDef.title, base, body, head: scriptTag(base), bodyClass: 'main contract mode-prompt' });
}
