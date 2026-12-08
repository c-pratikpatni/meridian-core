// Message area of the contract screen: errors, overrides and the Txn Complete line.
// Msg = {field?, mv?, link?, text, senior?}; the full text is `${link} ${text}` when link is set.
import { h, page } from '../html.js';

// The id of the input an error points at: fieldName:F, or fieldName:F:mv for multi-values.
export const fieldRef = (msg) => `fieldName:${msg.field}${msg.mv !== undefined ? `:${msg.mv}` : ''}`;

function errorRow(msg, base) {
  const label = msg.link && msg.field
    ? `<a href="#" data-field="${h(fieldRef(msg))}">${h(msg.link)}</a> ${h(msg.text)}`
    : h(msg.link ? `${msg.link} ${msg.text}` : msg.text);
  return `<tr><td class="erricon"><img src="${h(base)}/static/icons/error.svg" alt="Error" title="Error"></td><td class="errtext">${label}</td></tr>`;
}

const overrideText = (msg) => (msg.link ? `${msg.link} ${msg.text}` : msg.text);

function overrideRow(msg, base) {
  const text = overrideText(msg);
  return `<tr><td class="erricon"><img src="${h(base)}/static/icons/warning.svg" alt="Override" title="Override"></td><td class="ovtext">${h(text)}</td></tr>`;
}

export function renderMessages({ errors = [], overrides = [], message = '', base = '' }) {
  let out = '';
  if (message) {
    out += `<table class="messages"><tr><td class="message">${h(message)}</td></tr></table>`;
  }
  if (errors.length || overrides.length) {
    out += '<div id="error_box">';
    if (errors.length) out += `<table id="errors">${errors.map((m) => errorRow(m, base)).join('')}</table>`;
    if (overrides.length) {
      out += `<table id="overrides"><tr><th colspan="2" class="ovhead">Overrides</th></tr>${overrides.map((m) => overrideRow(m, base)).join('')}`;
      // Overrides can only be accepted once no error is left. Each override shown is posted back
      // with the acceptance: commit accepts these texts only, never one the user did not see.
      if (!errors.length) {
        const shown = overrides.map((m) => `<input type="hidden" name="acceptedOverride" value="${h(overrideText(m))}">`).join('');
        out += `<tr><td></td><td class="ovaccept"><a href="javascript:commitOverrides()">Accept Overrides</a>${shown}</td></tr>`;
      }
      out += '</table>';
    }
    out += '</div>';
  }
  return out;
}

// A main-frame page holding only messages (invalid command, placeholders) or extra body HTML.
export function renderMessagePage({ base = '', errors = [], notice = '', body = '' }) {
  const content = `${renderMessages({ errors, base })}${notice ? `<div class="notice">${h(notice)}</div>` : ''}${body}`;
  return page({ title: 'Meridian Core', base, bodyClass: 'main', body: content });
}
