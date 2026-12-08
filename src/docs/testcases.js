// Reads the demo test cases and the requirements each one lists.

const HEADING = /^## (DEMO-TC-\d+) — (.+?)\s*$/;
const REQ_LINE = /^\*\*Requirements:\*\* (.+)$/;

export function parseTestCases(markdown) {
  const cases = [];
  let cur = null;
  for (const line of markdown.split('\n')) {
    const h = HEADING.exec(line);
    if (h) {
      cur = { id: h[1], title: h[2], reqs: null };
      cases.push(cur);
    } else if (/^## /.test(line)) {
      cur = null;
    } else if (cur && cur.reqs === null) {
      const m = REQ_LINE.exec(line);
      if (m) cur.reqs = m[1].split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return cases;
}
