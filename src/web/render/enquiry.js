// Enquiry screens: selection criteria (form#enqsel), results grid (table#enquiryResponseData),
// the Authorise/Delete layout (results over an iframe named cosRecord) and the lookup popup.
import { h, page } from '../html.js';
import { renderMessages } from './messages.js';
import { OPERATORS } from '../../engine/enquiry.js';
import { illustrativeBanner } from './contract.js';

const DRILL = {
  View: { fn: 'S', icon: 'view' },
  Authorise: { fn: 'A', icon: 'authorise' },
  Delete: { fn: 'D', icon: 'delete' },
  // Runs the enquiry's schedule enquiry (scheduleEnquiry, default LOAN.SCHEDULE) for the row
  // instead of opening a record.
  Schedule: { icon: 'calendar', command: (open, id, enqDef) => `ENQ ${enqDef.scheduleEnquiry ?? 'LOAN.SCHEDULE'} @ID EQ ${id}` },
};

const scriptTag = (base) => `<script src="${h(base)}/static/t24.js" defer></script>`;
const img = (base, name, alt, cls = '') =>
  `<img src="${h(base)}/static/icons/${name}.svg" alt="${h(alt)}" title="${h(alt)}"${cls ? ` class="${h(cls)}"` : ''}>`;
// An icon that is a link when href is set, else greyed.
const tool = (base, name, alt, href) => (href ? `<a href="${h(href)}">${img(base, name, alt)}</a>` : img(base, name, alt, 'disabled'));

/** Query string for /enquiry carrying the criteria as field<n>/op<n>/value<n>. */
export function enquiryQuery(name, criteria = [], extra = {}) {
  const q = new URLSearchParams({ name });
  criteria.forEach((c, i) => {
    q.set(`field${i + 1}`, c.field);
    q.set(`op${i + 1}`, c.op);
    q.set(`value${i + 1}`, c.value);
  });
  for (const [k, v] of Object.entries(extra)) q.set(k, String(v));
  return q.toString();
}

const fieldLabel = (appDef, f) => (f === '@ID' ? 'ID' : appDef.fields.get(f)?.label ?? f);

/** renderSelection({R, base, enqDef, appDef, criteria, errors}) → the selection-criteria screen. */
export function renderSelection({ R, base = '', enqDef, appDef, criteria = [], errors = [] }) {
  const rows = enqDef.selection.map((f, i) => {
    const n = i + 1;
    const c = criteria.find((x) => x.field === f);
    const op = c?.op ?? 'EQ';
    const opts = Object.entries(OPERATORS).map(([code, label]) =>
      `<option value="${code}"${code === op ? ' selected' : ''}>${h(label)}</option>`).join('');
    return `<tr><td class="cap"><label for="value${n}">${h(fieldLabel(appDef, f))}</label><input type="hidden" name="field${n}" value="${h(f)}"></td>`
      + `<td><select id="operand${n}" name="op${n}">${opts}</select></td>`
      + `<td><input type="text" id="value${n}" name="value${n}" value="${h(c?.value ?? '')}" size="30"></td></tr>`;
  }).join('');
  const body = `
<div class="enqtitle" id="enqTitle">${h(enqDef.title ?? enqDef.name)}</div>${illustrativeBanner(enqDef)}
${renderMessages({ errors, base })}
<form id="enqsel" name="enqsel" method="get" action="${h(R)}/enquiry" autocomplete="off">
<input type="hidden" id="enqname" name="name" value="${h(enqDef.name)}">
<input type="hidden" name="run" value="Y">
<table class="enqsel">
<tr><th>Selection Field</th><th>Operand</th><th>Value</th></tr>
${rows}
</table>
<div class="enqselActions"><button type="submit" class="btn" title="Run Selection">Find</button>
<a href="javascript:T24.clearSelection()" id="clearSelection">Clear Selection</a></div>
</form>`;
  return page({ title: enqDef.title ?? enqDef.name, base, body, head: scriptTag(base), bodyClass: 'main enquiry' });
}

function header(base, result, links = {}) {
  const { total, page: p, pageSize, pages } = result;
  const from = total ? (p - 1) * pageSize + 1 : 0;
  const to = Math.min(p * pageSize, total);
  const paging = links.page
    ? `<td class="paging">${tool(base, 'first', 'First Page', p > 1 && links.page(1))}${tool(base, 'prev', 'Previous Page', p > 1 && links.page(p - 1))}`
      + `<span class="pageno">Page ${p} of ${pages}</span>`
      + `${tool(base, 'next', 'Next Page', p < pages && links.page(p + 1))}${tool(base, 'last', 'Last Page', p < pages && links.page(pages))}</td>`
    : '';
  const tools = links.refresh || links.select
    ? `<td class="enqtools">${tool(base, 'refresh', 'Refresh', links.refresh)}${tool(base, 'newsel', 'New Selection', links.select)}</td>`
    : '';
  return `<table id="enqheader"><tr><td class="results">Results ${from} - ${to} of ${total}</td>${tools}${paging}</tr></table>`;
}

// The results grid. tableId/prefix name a section's grid (the main one is table#enquiryResponseData
// with headers columnHeaderText<n> and rows r<n>).
function grid({ R, base, enqDef, columns, rows, drill, target, attrs = '', tableId = 'enquiryResponseData', prefix = '' }) {
  const headId = (i) => (prefix ? `${prefix}Header${i + 1}` : `columnHeaderText${i + 1}`);
  const heads = columns.map((c, i) => `<th id="${headId(i)}">${h(c.label)}</th>`).join('');
  const drillCell = (id, rowOpen) => {
    if (!drill.length) return '';
    const open = rowOpen ?? enqDef.open ?? enqDef.application;
    return `<td class="drill">${drill.map((d) => {
      const href = `${R}/command?cmd=${encodeURIComponent(DRILL[d].command?.(open, id, enqDef) ?? `${open} ${DRILL[d].fn} ${id}`)}`;
      return `<a href="${h(href)}" target="${h(target)}">${img(base, DRILL[d].icon, d)}</a>`;
    }).join('')}</td>`;
  };
  const body = rows.length
    ? rows.map((r, i) => `<tr id="${prefix}r${i + 1}" data-id="${h(r.id)}">${r.cells.map((c) => `<td>${h(c)}</td>`).join('')}${drillCell(r.id, r.open)}</tr>`).join('')
    : `<tr class="empty"><td colspan="${columns.length + (drill.length ? 1 : 0)}">No records matched the selection criteria</td></tr>`;
  return `<table id="${tableId}" class="enqgrid"${attrs}><thead><tr>${heads}${drill.length ? '<th class="drill"></th>' : ''}</tr></thead><tbody>${body}</tbody></table>`;
}

// Section grids below the main results (see runSections): div#enqSection<n> with a subtitle and
// table#enqSection<n>Data.
function renderSections(R, base, sections) {
  return sections.map(({ section, result }, i) => {
    const prefix = `enqSection${i + 1}`;
    const drill = (section.drilldowns ?? []).filter((d) => DRILL[d]);
    return `<div class="enqSection" id="${prefix}"><div class="enqsubtitle">${h(section.title ?? section.application)}</div>
${grid({ R, base, enqDef: section, columns: section.columns, rows: result.rows, drill, target: '_self', tableId: `${prefix}Data`, prefix })}
</div>`;
  }).join('\n');
}

/**
 * renderResults({R, base, enqDef, criteria, result, sections}) → the results screen. An enquiry with
 * `layout: authorise` puts the results above an iframe named cosRecord; drill-downs open there.
 * `sections` (from runSections) render as further titled grids below the results.
 */
export function renderResults({ R, base = '', enqDef, criteria = [], result, sections = [] }) {
  const authorise = enqDef.layout === 'authorise';
  const drill = (enqDef.drilldowns ?? []).filter((d) => DRILL[d]);
  const url = (extra) => `${R}/enquiry?${enquiryQuery(enqDef.name, criteria, extra)}`;
  const links = {
    refresh: url({ run: 'Y', page: result.page }),
    select: enqDef.selection.length ? url({ sel: 'Y' }) : null,
    page: (n) => url({ run: 'Y', page: n }),
  };
  const results = `<div id="enqResults" data-refresh="${h(links.refresh)}">
<div class="enqtitle" id="enqTitle">${h(enqDef.title ?? enqDef.name)}</div>${illustrativeBanner(enqDef)}
${header(base, result, links)}${result.note ? `\n<div class="enqnote" id="enqNote">${h(result.note)}</div>` : ''}
${grid({ R, base, enqDef, columns: (result.columns ?? enqDef.columns).map((c) => (typeof c === 'string' ? { label: c } : c)), rows: result.rows, drill, target: authorise ? 'cosRecord' : '_self' })}
${renderSections(R, base, sections)}</div>`;
  const body = authorise
    ? `${results}\n<iframe name="cosRecord" id="cosRecord" title="Record"></iframe>`
    : results;
  return page({ title: enqDef.title ?? enqDef.name, base, body, head: scriptTag(base), bodyClass: `main enquiry${authorise ? ' authlist' : ''}` });
}

/**
 * renderLookup({R, base, appDef, target, filter, where, columns, result}) → the lookup popup: LIVE
 * ids plus the enrichment column, a filter box (keeping `where` {field, value} as hidden inputs),
 * and rows that hand their id back to the opener.
 */
export function renderLookup({ R, base = '', appDef, target, filter = '', where = null, columns, result }) {
  const keep = where ? `<input type="hidden" name="wfield" value="${h(where.field)}">\n<input type="hidden" name="wvalue" value="${h(where.value)}">\n` : '';
  const body = `
<div class="enqtitle" id="enqTitle">${h(appDef.title)}</div>
<form id="lookupForm" method="get" action="${h(R)}/lookup" autocomplete="off">
<input type="hidden" name="app" value="${h(appDef.application)}">
<input type="hidden" name="target" value="${h(target)}">
${keep}<label for="filter">Filter</label> <input type="text" id="filter" name="filter" value="${h(filter)}" size="24">
<button type="submit" class="btn">Find</button>
</form>
${header(base, result)}
${grid({ R, base, enqDef: {}, columns, rows: result.rows, drill: [], attrs: ` data-target="${h(target)}"` })}`;
  return page({ title: `${appDef.title} Lookup`, base, body, head: scriptTag(base), bodyClass: 'main enquiry lookup' });
}
