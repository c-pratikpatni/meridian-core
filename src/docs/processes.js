// Process guides from docs-src/processes/*.yaml: who does what, on which menu and screen.
// `dirs` are process folders searched in order (leaf release first): the first file of a name wins.
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { parseCommand } from '../engine/commands.js';
import { appDefOf } from '../engine/enquiry.js';
import { menuEntries, menuPath } from './rules.js';

const ROLES = { INPUTTER: 'Inputter (maker)', AUTHORISER: 'Authoriser (checker)', SENIOR: 'Senior authoriser' };
const NOTE = "Illustrative: this process is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.";

function screenOf(release, command) {
  const cmd = parseCommand(command);
  if (cmd.type === 'ENQ') return release.enquiries.get(cmd.name)?.title ?? '';
  if (cmd.type === 'APP') {
    const key = cmd.version ? `${cmd.app},${cmd.version}` : cmd.app;
    return (release.apps.get(key) ?? appDefOf(release, cmd.app))?.title ?? '';
  }
  return '';
}

export async function processPages(release, dirs) {
  const pages = [];
  const errors = [];
  const sources = new Map();
  for (const dir of dirs) {
    if (!existsSync(dir)) continue;
    for (const f of await readdir(dir)) if (f.endsWith('.yaml') && !sources.has(f)) sources.set(f, path.join(dir, f));
  }
  const entries = menuEntries(release);
  const files = [...sources.keys()].sort();
  for (const file of files) {
    const label = `processes/${file}`;
    let raw;
    try {
      raw = parse(await readFile(sources.get(file), 'utf8')) ?? {};
    } catch (e) {
      errors.push(`${label}: ${e.message}`);
      continue;
    }
    const rows = [];
    (raw.steps ?? []).forEach((s, i) => {
      const n = i + 1;
      if (!ROLES[s.role]) errors.push(`${label}: step ${n}: unknown role ${s.role}`);
      let menu = '';
      let screen = '';
      if (s.command) {
        const hits = entries.filter((e) => e.command === s.command);
        if (!hits.length) errors.push(`${label}: step ${n}: command ${s.command} is not on any menu`);
        else {
          menu = hits.map(menuPath).join('; ');
          screen = screenOf(release, s.command);
        }
      }
      rows.push([n, ROLES[s.role] ?? String(s.role), menu, screen, s.text ?? '']);
    });
    const blocks = [];
    if (raw.illustrative) blocks.push({ note: NOTE });
    if (raw.intro) blocks.push({ p: raw.intro });
    blocks.push({ table: { head: ['Step', 'Role', 'Menu', 'Screen', 'What to do'], rows } });
    pages.push({ path: `processes/${path.basename(file, '.yaml')}.md`, title: raw.title ?? path.basename(file, '.yaml'), blocks });
  }
  return { pages, errors };
}
