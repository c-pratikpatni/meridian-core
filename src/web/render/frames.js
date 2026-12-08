// Frameset, banner, menu and empty main frame.
import { h, page } from '../html.js';
import { displayDate } from '../../engine/dates.js';

export function renderFrameset({ R }) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Meridian Core</title></head>
<frameset rows="76,*" border="1" frameborder="1">
  <frame name="banner" id="banner" src="${h(R)}/banner" scrolling="no" noresize>
  <frameset cols="360,*" border="1" frameborder="1">
    <frame name="menu" id="menu" src="${h(R)}/menu">
    <frame name="main" id="main" src="${h(R)}/home">
  </frameset>
</frameset>
</html>`;
}

// ctx: request Ctx (see src/web/context.js); companies: [{id, name, mnemonic}] the user may switch to.
export function renderBanner({ R, base, ctx, companies }) {
  const options = companies.map((c) =>
    `<option value="${h(c.id)}"${c.id === ctx.company.id ? ' selected' : ''}>${h(c.mnemonic)} &mdash; ${h(c.name)}</option>`).join('');
  const tools = companies.length > 1
    ? `<form id="changeCompany" method="post" action="${h(R)}/company" target="_top">
        <label for="company">Change Company</label>
        <select id="company" name="company">${options}</select>
        <input type="submit" class="btn" value="Go">
      </form>`
    : '';
  const body = `
<table id="bannerTable"><tr>
  <td class="bannerBrand">
    <div><img src="${h(base)}/static/logo.svg" alt="Meridian Core logo"><span class="brand">Meridian Core</span><span class="release">${h(ctx.release.label)}</span></div>
    <form id="commandForm" action="${h(R)}/command" method="get" target="main" onsubmit="return runCommand();">
      <input type="text" id="commandValue" name="commandValue" list="commandHistory" autocomplete="off" title="Command line">
      <img id="cmdline_img" src="${h(base)}/static/icons/go.svg" alt="Go" title="Go" onclick="runCommand()">
      <datalist id="commandHistory"></datalist>
    </form>
  </td>
  <td class="bannerInfo">
    <div id="welcome">Welcome ${h(ctx.user.name)}</div>
    <div id="companyDisplay">${h(ctx.company.mnemonic)} &mdash; ${h(ctx.company.name)}</div>
    <div id="businessDate">Business Date: ${h(displayDate(ctx.today))}</div>
  </td>
  <td class="bannerLinks">
    <details id="tools"><summary>Tools &#9656;</summary><div class="toolsMenu">${tools}
      <a href="#" class="disabled" title="Not available in demo">Change Password</a></div></details> |
    <a href="#" id="help" title="Help">Help</a> |
    <a href="${h(R)}/signoff" id="signOff" target="_top">Sign Off</a>
  </td>
</tr></table>
<script src="${h(base)}/static/t24.js"></script>
<script>T24.initCommandLine(${JSON.stringify(R).replace(/</g, '\\u003c')});</script>`;
  return page({ title: 'Meridian Core', base, body, bodyClass: 'banner' });
}

function menuItems(R, items) {
  return items.map((it) => {
    if (it.children?.length) {
      return `<li class="clsHasKids"><span>${h(it.label)}</span><ul>${menuItems(R, it.children)}</ul></li>`;
    }
    if (!it.command) return `<li><span class="empty">${h(it.label)}</span></li>`;
    return `<li><a target="main" href="${h(R)}/command?cmd=${h(encodeURIComponent(it.command))}">${h(it.label)}</a></li>`;
  }).join('');
}

function column(R, heading, items) {
  const tree = items.length ? `<ul>${menuItems(R, items)}</ul>` : '<div class="empty">No items</div>';
  return `<td class="menuCol"><div class="menuHead">${h(heading)}</div>${tree}</td>`;
}

export function renderMenu({ R, base, release }) {
  const body = `
<div id="pane_"><table class="menuCols"><tr>
${column(R, 'Conventional', release.menus.conventional)}
${column(R, 'Islamic', release.menus.islamic)}
</tr></table></div>
<script>
document.getElementById('pane_').addEventListener('click', function (e) {
  var li = e.target.parentNode;
  if (e.target.tagName === 'SPAN' && li.classList.contains('clsHasKids')) li.classList.toggle('closed');
});
</script>`;
  return page({ title: 'Menu', base, body, bodyClass: 'menu' });
}

// `?NAME` on the command line: the menu item whose name (or label written as NAME.WITH.DOTS) matches.
const menuName = (it) => String(it.name ?? it.label ?? '').trim().toUpperCase().replace(/\s+/g, '.');
export function findMenu(menus, name) {
  const want = String(name).toUpperCase();
  const walk = (items = []) => {
    for (const it of items) {
      if (it.children?.length && menuName(it) === want) return it;
      const found = walk(it.children);
      if (found) return found;
    }
    return null;
  };
  return walk(menus.conventional) ?? walk(menus.islamic);
}

// A submenu shown in the main frame as a plain list of links.
export function renderMenuList({ R, item }) {
  return `<div id="menuList" class="notice"><div class="title">${h(item.label)}</div><ul>${menuItems(R, item.children ?? [])}</ul></div>`;
}

export function renderHome({ base }) {
  return page({ title: 'Meridian Core', base, body: '<div id="workarea"></div>', bodyClass: 'main' });
}
