// HTML escaping and the standard page wrapper.
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function h(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

// base = config.baseUrl ('' by default) so pages never carry absolute localhost links.
export function page({ title, body, base = '', head = '', bodyClass = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${h(title)}</title>
<link rel="stylesheet" href="${h(base)}/static/t24.css">
<link rel="icon" href="${h(base)}/static/logo.svg" type="image/svg+xml">
${head}
</head>
<body${bodyClass ? ` class="${h(bodyClass)}"` : ''}>
${body}
</body>
</html>`;
}

// A tiny page that sends the whole window (not just the current frame) to `url`.
export function topRedirect(url) {
  const u = JSON.stringify(String(url)).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Meridian Core</title>
<script>top.location.href = ${u};</script></head>
<body><a href="${h(url)}" target="_top">Sign in</a></body></html>`;
}
