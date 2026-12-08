// Front page of the generated documentation.
const byTitle = (a, b) => (a.title < b.title ? -1 : a.title > b.title ? 1 : 0);

export function indexPage(release, pages) {
  const link = (p) => ({ text: p.title, href: p.path });
  const under = (prefix) => pages.filter((p) => p.path.startsWith(prefix));
  const blocks = [];
  const spec = pages.filter((p) => p.path === 'functional-specification.md');
  const tables = pages.filter((p) => p.path === 'code-tables.md');
  const section = (text, items) => {
    if (items.length) blocks.push({ h: 2, text }, { links: items });
  };
  section("What's new", pages.filter((p) => p.path.startsWith('whats-new-')).map(link));
  section('Functional specification', spec.map(link));
  section('Screen guides', under('guides/').sort(byTitle).map(link));
  section('Processes', under('processes/').sort(byTitle).map(link));
  section('Code tables', tables.map(link));
  blocks.push({ h: 2, text: 'Complete documentation' }, { links: [{ text: 'all.html', href: 'all.html' }, { text: 'all.pdf', href: 'all.pdf' }] });
  return { path: 'index.md', title: `${release.bankName} — Wholesale Core documentation, release ${release.label}`, blocks };
}
