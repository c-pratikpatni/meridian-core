// Page model → Markdown and one self-contained HTML document. Pure and deterministic.
// Page = {path, title, blocks}; block = {h,text} | {p} | {note} | {list, ordered?} | {table:{head,rows}} | {links:[{text,href}]}.

export const pageId = (p) => p.replace(/\.md$/, '').replace(/[/.]/g, '-');

const clean = (s) => s.replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n+$/, '') + '\n';
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

export function toMarkdown(page) {
  const out = [`# ${page.title}`];
  for (const b of page.blocks) {
    if (b.h) out.push(`${'#'.repeat(b.h)} ${b.text}`);
    else if (b.p !== undefined) out.push(b.p);
    else if (b.note !== undefined) out.push(`> ${b.note}`);
    else if (b.list) out.push(b.list.map((t, i) => `${b.ordered ? `${i + 1}.` : '-'} ${t}`).join('\n'));
    else if (b.table) {
      const { head, rows } = b.table;
      out.push([
        `| ${head.map(cell).join(' | ')} |`,
        `| ${head.map(() => '---').join(' | ')} |`,
        ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`),
      ].join('\n'));
    } else if (b.links) out.push(b.links.map((l) => `- [${l.text}](${l.href})`).join('\n'));
  }
  return clean(out.join('\n\n'));
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s) => esc(s).replace(/`([^`]*)`/g, '<code>$1</code>');
const hrefOf = (h) => (/^[^#:]*\.md$/.test(h) ? `#${pageId(h)}` : h);

const CSS = `@page { size: A4; margin: 20mm; }
body { font-family: Georgia, "Times New Roman", serif; font-size: 11pt; line-height: 1.45; color: #111; margin: 0 auto; max-width: 190mm; }
h1 { font-size: 20pt; margin: 0 0 12pt; }
h2 { font-size: 15pt; margin: 18pt 0 6pt; }
h3 { font-size: 12.5pt; margin: 14pt 0 4pt; }
h4 { font-size: 11pt; margin: 10pt 0 4pt; }
code { font-family: Menlo, Consolas, monospace; font-size: 9.5pt; background: #f2f2f2; padding: 0 2pt; }
table { border-collapse: collapse; width: 100%; margin: 6pt 0 10pt; font-size: 9.5pt; }
th, td { border: 1px solid #888; padding: 3pt 5pt; text-align: left; vertical-align: top; }
th { background: #e8e8e8; }
blockquote { margin: 6pt 0; padding: 4pt 10pt; border-left: 3pt solid #888; background: #f6f6f6; }
section { page-break-before: always; }
section.first, nav + section { page-break-before: auto; }
nav ol { padding-left: 18pt; }
a { color: inherit; }`;

function blockHtml(b) {
  if (b.h) return `<h${b.h}>${inline(b.text)}</h${b.h}>`;
  if (b.p !== undefined) return `<p>${inline(b.p)}</p>`;
  if (b.note !== undefined) return `<blockquote>${inline(b.note)}</blockquote>`;
  if (b.list) {
    const tag = b.ordered ? 'ol' : 'ul';
    return `<${tag}>\n${b.list.map((t) => `<li>${inline(t)}</li>`).join('\n')}\n</${tag}>`;
  }
  if (b.table) {
    const { head, rows } = b.table;
    return [
      '<table>',
      `<thead><tr>${head.map((h) => `<th>${inline(h)}</th>`).join('')}</tr></thead>`,
      '<tbody>',
      ...rows.map((r) => `<tr>${r.map((c) => `<td>${inline(String(c ?? '').replace(/\r?\n/g, ' '))}</td>`).join('')}</tr>`),
      '</tbody>',
      '</table>',
    ].join('\n');
  }
  if (b.links) return `<ul>\n${b.links.map((l) => `<li><a href="${esc(hrefOf(l.href))}">${inline(l.text)}</a></li>`).join('\n')}\n</ul>`;
  return '';
}

export function toHtml(pages, { title }) {
  const parts = [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    `<title>${esc(title)}</title>`,
    `<style>\n${CSS}\n</style>`,
    '</head>',
    '<body>',
    `<h1>${esc(title)}</h1>`,
    '<nav>',
    '<h2>Contents</h2>',
    '<ol>',
    ...pages.map((p) => `<li><a href="#${pageId(p.path)}">${esc(p.title)}</a></li>`),
    '</ol>',
    '</nav>',
  ];
  for (const p of pages) {
    parts.push(`<section id="${pageId(p.path)}">`, `<h1>${esc(p.title)}</h1>`, ...p.blocks.map(blockHtml).filter(Boolean), '</section>');
  }
  parts.push('</body>', '</html>');
  return clean(parts.join('\n'));
}
