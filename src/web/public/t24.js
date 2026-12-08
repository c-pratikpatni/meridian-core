/* Meridian Core browser behaviour: contract screen (tabs, toolbar, multi-values, error links,
   hot fields, lookups, calendar, Enter = Commit), enquiry screens (clear selection, lookup popup,
   Authorise/Delete list refresh) and the banner command line with history. */
(function () {
  'use strict';
  var MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  var T24 = window.T24 = window.T24 || {};

  function form() { return document.getElementById('appreq') || document.getElementById('idPrompt'); }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function commandUrl(cmd) { return form().getAttribute('data-r') + '/command?cmd=' + encodeURIComponent(cmd); }

  /* ---------- tabs ---------- */
  window.changetab = function (tabId) {
    var body = $('tabBody');
    if (!body || !$(tabId)) return;
    Array.prototype.forEach.call(body.children, function (div) {
      div.style.display = div.id === tabId ? '' : 'none';
    });
    Array.prototype.forEach.call(document.querySelectorAll('#headtab a'), function (a) {
      var on = (a.getAttribute('href') || '').indexOf("'" + tabId + "'") >= 0;
      a.className = on ? 'active-tab' : 'nonactive-tab';
    });
    if ($('activeTab')) $('activeTab').value = tabId;
  };

  /* ---------- toolbar ---------- */
  // The id box may have been edited; the record that is open is the one posted.
  function restoreId() {
    var box = $('transactionId');
    if (box && form().id === 'appreq') box.value = box.getAttribute('data-original');
  }
  window.doAction = function (action) {
    var f = form();
    if (!f || f.id !== 'appreq') return;
    restoreId();
    $('action').value = action;
    f.submit();
  };
  window.commitOverrides = function () {
    $('acceptOverrides').value = 'Y';
    window.doAction('COMMIT');
  };
  window.newDeal = function () {
    var f = form();
    var box = $('transactionId');
    if (f.getAttribute('data-manual') === 'Y') {
      box.value = '';
      box.setAttribute('data-new', 'Y');
      box.focus();
    } else {
      location.href = commandUrl(f.getAttribute('data-app') + ' I F3');
    }
  };
  function say(text) { var m = $('moreMsg'); if (m) m.textContent = text; }
  window.moreActions = function () {
    var sel = $('moreActions');
    var app = form().getAttribute('data-app');
    switch (sel.value) {
      case 'LIVE': location.href = commandUrl(app + ' L'); break;
      case 'UNAUTH': location.href = commandUrl(app + ' E'); break;
      case 'AUDIT': {
        var tabs = document.querySelectorAll('#tabBody > div');
        if (tabs.length) window.changetab(tabs[tabs.length - 1].id);
        say('');
        break;
      }
      case '': say(''); break;
      default: say('NOT AVAILABLE IN DEMO');
    }
  };
  window.showHelp = function () { say('NOT AVAILABLE IN DEMO'); };

  /* ---------- fields ---------- */
  function fieldOf(id) {
    var el = $(id);
    if (el) return el;
    var m = /^fieldName:([^:]+)((?::\d+)*)$/.exec(id);
    if (!m) return null;
    // Radios: radio:<tab>:F[:mv]; sub-value fields: fieldName:F:mv:1.
    var list = document.querySelectorAll('input[type=radio]');
    for (var i = 0; i < list.length; i++) {
      if (new RegExp('^radio:[^:]*:' + esc(m[1]) + esc(m[2]) + '$').test(list[i].name)) return list[i];
    }
    return $(id + ':1') || $('fieldName:' + m[1]);
  }
  T24.focusField = function (id) {
    var el = fieldOf(id);
    if (!el) return;
    var tab = el.closest('.tabContent');
    if (tab) window.changetab(tab.id);
    el.focus();
  };
  window.lookupReturn = function (target, value) {
    var el = fieldOf(target);
    if (!el) return;
    el.value = value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.focus();
  };
  window.openLookup = function (url) {
    var w = window.open(url, 'lookup', 'width=680,height=540,resizable=yes,scrollbars=yes');
    if (w) w.focus();
    return false;
  };
  function displayDate(iso) {
    var p = iso.split('-');
    return p[2] + ' ' + MONTHS[Number(p[1]) - 1] + ' ' + p[0];
  }
  function openCalendar(img) {
    var target = $(img.getAttribute('data-target'));
    if (!target) return;
    var pick = document.createElement('input');
    pick.type = 'date';
    pick.className = 'calendarPicker';
    img.parentNode.insertBefore(pick, img.nextSibling);
    pick.addEventListener('change', function () {
      if (pick.value) {
        target.value = displayDate(pick.value);
        target.dispatchEvent(new Event('change', { bubbles: true }));
      }
      pick.remove();
    });
    pick.addEventListener('blur', function () { setTimeout(function () { pick.remove(); }, 200); });
    try { pick.showPicker(); } catch (e) { pick.focus(); }
  }

  /* ---------- multi-values ---------- */
  function rowsOf(field) {
    return Array.prototype.slice.call(document.querySelectorAll('tr.fieldRow[data-field="' + field + '"]'));
  }
  // Rewrites ids/names so the rows of `field` are numbered 1..n again. Renaming a checked radio into
  // a group that still has a checked member unchecks that member, so after an insert the rows are
  // renamed from the end (each moves to a name already freed) and after a delete from the start.
  function renumber(field, fromEnd) {
    var rows = rowsOf(field);
    var order = rows.map(function (row, i) { return i; });
    if (fromEnd) order.reverse();
    var f = esc(field);
    var reField = new RegExp('^(fieldName:' + f + '):\\d+');
    var reRadio = new RegExp('^(radio:[^:]*:' + f + '):\\d+');
    var reCap = new RegExp('^fieldCaption:' + f + '(:\\d+)?$');
    var reEnri = new RegExp('^enri_' + f + '(:\\d+)?$');
    order.forEach(function (i) {
      var row = rows[i];
      var n = i + 1;
      row.setAttribute('data-mv', String(n));
      Array.prototype.forEach.call(row.querySelectorAll('[id],[name],[for],[data-target]'), function (el) {
        ['id', 'name', 'for', 'data-target'].forEach(function (attr) {
          var v = el.getAttribute(attr);
          if (!v) return;
          var nv = v.replace(/:new$/, '').replace(reField, '$1:' + n).replace(reRadio, '$1:' + n);
          if (reCap.test(nv)) nv = 'fieldCaption:' + field + (n > 1 ? ':' + n : '');
          if (reEnri.test(nv)) nv = 'enri_' + field + (n > 1 ? ':' + n : '');
          if (nv !== v) el.setAttribute(attr, nv);
        });
      });
      var cap = row.querySelector('td.cap span');
      if (cap) {
        var label = cap.getAttribute('data-label');
        cap.textContent = cap.getAttribute('data-index') === 'Y' ? label + '.' + n : n === 1 ? label : '';
        // Accessible names follow the new number: Label.n, or Label.n.sv inside a sub-value.
        Array.prototype.forEach.call(row.querySelectorAll('[aria-label]'), function (el) {
          var sv = el.closest('div.sv');
          el.setAttribute('aria-label', label + '.' + n + (sv ? '.' + sv.getAttribute('data-sv') : ''));
        });
      }
      var del = row.querySelector('img[data-op="del"]');
      if (del) del.classList.toggle('hidden', rows.length < 2);
    });
  }
  function clearRow(row) {
    var svs = row.querySelectorAll('div.sv');
    for (var i = 1; i < svs.length; i++) svs[i].remove();
    Array.prototype.forEach.call(row.querySelectorAll('input,select'), function (el) {
      if (el.type === 'radio') el.checked = el.value === '';
      else if (el.tagName === 'SELECT') el.selectedIndex = 0;
      else el.value = '';
    });
    Array.prototype.forEach.call(row.querySelectorAll('.enri'), function (e) { e.textContent = ''; });
    Array.prototype.forEach.call(row.querySelectorAll('.err'), function (e) { e.classList.remove('err'); });
  }
  function multiValue(img) {
    var row = img.closest('tr.fieldRow');
    var field = row.getAttribute('data-field');
    var op = img.getAttribute('data-op');
    if (op === 'add') {
      var copy = row.cloneNode(true);
      // Radios in the copy must not share the source row's group while being renumbered.
      Array.prototype.forEach.call(copy.querySelectorAll('input[type=radio]'), function (r) { r.name += ':new'; });
      clearRow(copy);
      row.parentNode.insertBefore(copy, row.nextSibling);
      renumber(field, true);
      var first = copy.querySelector('input,select');
      if (first) first.focus();
    } else if (op === 'del') {
      if (rowsOf(field).length < 2) return;
      row.remove();
      renumber(field);
    } else if (op === 'sv') {
      var svs = row.querySelectorAll('div.sv');
      var lastSv = svs[svs.length - 1];
      var sv = lastSv.cloneNode(true);
      var n = svs.length + 1;
      Array.prototype.forEach.call(sv.querySelectorAll('[id],[name]'), function (el) {
        ['id', 'name'].forEach(function (attr) {
          var v = el.getAttribute(attr);
          if (v) el.setAttribute(attr, v.replace(/:\d+$/, ':' + n));
        });
        var acc = el.getAttribute('aria-label');
        if (acc) el.setAttribute('aria-label', acc.replace(/\.\d+$/, '.' + n));
        if (el.tagName === 'INPUT') el.value = '';
      });
      sv.setAttribute('data-sv', String(n));
      lastSv.parentNode.insertBefore(sv, lastSv.nextSibling);
    }
  }

  /* ---------- enquiries ---------- */
  T24.clearSelection = function () {
    var f = $('enqsel');
    if (!f) return;
    Array.prototype.forEach.call(f.querySelectorAll('input[type=text]'), function (el) { el.value = ''; });
    Array.prototype.forEach.call(f.querySelectorAll('select'), function (el) { el.selectedIndex = 0; });
  };
  // Authorise/Delete screen: re-reads the results above the cosRecord frame (the frame keeps its page).
  T24.reloadList = function () {
    var box = $('enqResults');
    if (!box) return;
    fetch(box.getAttribute('data-refresh'), { credentials: 'same-origin' })
      .then(function (r) { return r.text(); })
      .then(function (html) {
        var fresh = new DOMParser().parseFromString(html, 'text/html').getElementById('enqResults');
        if (fresh) box.replaceWith(document.importNode(fresh, true));
        else location.reload();
      })
      .catch(function () { location.reload(); });
  };
  // A record opened from an Authorise/Delete list tells the list when a transaction completed.
  function notifyList() {
    var msg = document.querySelector('td.message');
    if (!msg || msg.textContent.indexOf('Txn Complete:') !== 0) return;
    try {
      if (window.frameElement && window.frameElement.name === 'cosRecord' && parent.T24 && parent.T24.reloadList) parent.T24.reloadList();
    } catch (e) { /* not same-origin: nothing to refresh */ }
  }
  // Lookup popup: clicking a row writes its id into the opener's field and closes the popup.
  T24.initLookup = function () {
    var table = document.querySelector('body.lookup table#enquiryResponseData');
    if (!table) return;
    table.addEventListener('click', function (e) {
      var row = e.target.closest && e.target.closest('tr[data-id]');
      if (!row) return;
      e.preventDefault();
      if (window.opener && !window.opener.closed && window.opener.lookupReturn) {
        window.opener.lookupReturn(table.getAttribute('data-target'), row.getAttribute('data-id'));
      }
      window.close();
    });
    var filter = $('filter');
    if (filter) filter.focus();
  };

  /* ---------- contract screen wiring ---------- */
  T24.initContract = function () {
    var f = form();
    if (!f) return;
    var mode = f.getAttribute('data-mode');
    var box = $('transactionId');

    f.addEventListener('click', function (e) {
      var t = e.target;
      var link = t.closest && t.closest('#errors a[data-field]');
      if (link) { e.preventDefault(); T24.focusField(link.getAttribute('data-field')); return; }
      if (t.matches && t.matches('img.mvop')) { multiValue(t); return; }
      if (t.matches && t.matches('img.calendar')) openCalendar(t);
    });
    f.addEventListener('change', function (e) {
      var t = e.target;
      if (mode === 'INPUT' && t.getAttribute && t.getAttribute('hot') === 'Y') {
        // The server learns which hot field fired the refresh (e.g. CURRENCY re-defaults a basis).
        if ($('hotField')) $('hotField').value = t.name || '';
        window.doAction('REFRESH');
      }
    });
    f.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON') return;
      if (e.target === box) {
        var v = box.value.trim();
        if (f.id === 'idPrompt') return; // native submit → Edit
        if (v && (v !== box.getAttribute('data-original') || box.getAttribute('data-new') === 'Y')) {
          e.preventDefault();
          // A new id opens in the screen's own function (See stays See); New Deal always means Input.
          var fn = box.getAttribute('data-new') === 'Y' ? 'I' : ($('function') ? $('function').value : 'I');
          location.href = commandUrl(f.getAttribute('data-app') + ' ' + fn + ' ' + v);
          return;
        }
      }
      if (mode === 'INPUT' && f.id === 'appreq') {
        e.preventDefault();
        window.doAction('COMMIT');
      } else if (f.id === 'appreq') {
        e.preventDefault();
      }
    });
    f.addEventListener('submit', restoreId);
    // Focus the first error's field, else the first input.
    var firstErr = document.querySelector('#errors a[data-field]');
    if (firstErr) T24.focusField(firstErr.getAttribute('data-field'));
    else if (mode === 'PROMPT' && box) box.focus();
    else if (mode === 'INPUT') {
      var first = document.querySelector('#tabBody .tabContent:not([style*="none"]) input:not([type=hidden]), #tabBody .tabContent:not([style*="none"]) select');
      if (first) first.focus();
    }
  };

  /* ---------- banner command line with history ---------- */
  T24.initCommandLine = function (R) {
    var KEY = 'meridianCore.commandHistory';
    var box = $('commandValue');
    var list = $('commandHistory');
    function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
    function show(items) {
      list.innerHTML = '';
      items.forEach(function (v) { var o = document.createElement('option'); o.value = v; list.appendChild(o); });
    }
    function remember(v) {
      var items = load().filter(function (x) { return x !== v; });
      items.unshift(v);
      items = items.slice(0, 20);
      try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* storage blocked */ }
      show(items);
    }
    window.runCommand = function () {
      var v = box.value.trim();
      if (v) {
        remember(v);
        top.frames['main'].location.href = R + '/command?cmd=' + encodeURIComponent(v);
      }
      return false;
    };
    show(load());
  };

  function init() {
    notifyList();
    T24.initLookup();
    T24.initContract();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
