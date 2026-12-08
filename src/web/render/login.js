// Sign-in page (screenshot 1): header band, centred card, About link, blue footer.
import { h, page } from '../html.js';

export function renderLogin({ R, base, bankName, releaseLabel = '', error = '', signOnName = '' }) {
  const body = `
<div id="header"><img id="logo" src="${h(base)}/static/logo.svg" alt="Meridian Core logo"><span class="brand">Meridian Core</span></div>
<div id="signin-wrap">
  <div id="releaseLabel">Release ${h(releaseLabel)}</div>
  <form id="signOn" name="signOn" class="signin-card" method="post" action="${h(R)}/signon" autocomplete="off">
    <div id="title"><b>Meridian Core Sign in</b></div>
    <p class="hint">Usernames and passwords are case sensitive.</p>
    ${error ? `<div id="errorMessage" class="signin-error"><span class="errx">&#10007;</span> ${h(error)}</div>` : ''}
    <table>
      <tr><td class="lbl"><label for="signOnName">Username</label></td>
          <td><input type="text" id="signOnName" name="signOnName" value="${h(signOnName)}" maxlength="35" autofocus></td></tr>
      <tr><td class="lbl"><label for="password">Password</label></td>
          <td><input type="password" id="password" name="password" maxlength="35"></td></tr>
    </table>
    <div class="actions"><input type="submit" id="sign-in" class="btn" value="Sign in"></div>
  </form>
  <a id="aboutLink" href="#" onclick="var t=document.getElementById('aboutText');t.hidden=!t.hidden;return false;">About Meridian Core</a>
  <div id="aboutText" hidden>Meridian Core ${h(releaseLabel)} is a mock core-banking system for test-automation demos.</div>
</div>
<div id="footer">&copy; ${h(bankName || 'Gulf Meridian Bank')} &mdash; demo system</div>`;
  return page({ title: 'Meridian Core Sign in', base, body, bodyClass: 'signon' });
}
