// Functional specification page: the requirement files, printed as written.
import { displayDate } from '../engine/dates.js';

export const SPEC_ILLUSTRATIVE = "Illustrative: this chapter is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.";

const listOr = (ids) => (ids.length ? [...ids].sort().join(', ') : 'none');

// The release history of a release with a base: the root is issued, the leaf lists what it added,
// changed and withdrew. `labels` are the chain's release labels, root first.
function historyBlocks(release, requirements, labels) {
  if (!release.base) return [];
  const h = requirements.history ?? { added: [], changed: [], withdrawn: [] };
  const rows = labels.slice(0, -1).map((label, i) => [label, i === 0 ? 'Issued' : 'Updated']);
  rows.push([labels.at(-1) ?? release.label, `Added: ${listOr(h.added)}; Changed: ${listOr(h.changed)}; Withdrawn: ${listOr(h.withdrawn)}`]);
  return [{ h: 2, text: 'Document history' }, { table: { head: ['Release', 'Change'], rows } }];
}

export function specPage(release, requirements, seed, labels = [release.label]) {
  const title = `${release.bankName} — Wholesale Core Functional Specification, release ${release.label}`;
  const mods = requirements.modules;
  const blocks = [
    { h: 2, text: 'Document control' },
    {
      table: {
        head: ['Item', 'Value'],
        rows: [
          ['Document ID', `FS-WCB-${release.label}`],
          ['Version', '1.0'],
          ['Date', displayDate(seed.today)],
          ['Owner', `Core Banking Change Office, ${release.bankName}`],
          ['Status', 'Approved for testing'],
        ],
      },
    },
    ...historyBlocks(release, requirements, labels),
    { h: 2, text: '1. Scope' },
    { p: `This document specifies the functional requirements of the ${release.bankName} Wholesale Core release ${release.label}. It is organised in the following chapters.` },
    { list: mods.map((m, i) => `${i + 2}. ${m.title}`) },
  ];
  mods.forEach((m, i) => {
    blocks.push({ h: 2, text: `${i + 2}. ${m.title}` });
    if (m.illustrative) blocks.push({ note: SPEC_ILLUSTRATIVE });
    if (m.intro) blocks.push({ p: m.intro });
    for (const r of m.requirements) {
      blocks.push(
        { h: 3, text: `${r.id} — ${r.title}` },
        { p: r.statement },
        { table: { head: ['Type', 'Priority', 'Source'], rows: [[r.type, r.priority, r.source]] } },
        { p: 'Acceptance criteria' },
        { list: r.acceptance, ordered: true },
      );
    }
  });
  return { path: 'functional-specification.md', title, blocks };
}
