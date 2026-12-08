// Builds every generated document of one release in memory, then writes or compares them.
import { readFile, readdir, writeFile, mkdir, rm, rmdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { loadRelease } from '../engine/definitions.js';
import { loadRequirements, loadPlanted } from './requirements.js';
import { parseTestCases } from './testcases.js';
import { checkLinks } from './links.js';
import { readSeed } from './seed.js';
import { guidePages } from './guides.js';
import { specPage } from './spec.js';
import { processPages } from './processes.js';
import { codeTablesPage } from './code-tables.js';
import { whatsNewPage } from './whats-new.js';
import { indexPage } from './index-page.js';
import { toMarkdown, toHtml } from './render.js';
import { traceabilityFiles } from './answer-key.js';
import { resolveDocsSrc } from './paths.js';

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const posix = (p) => p.split(path.sep).join('/');
const rel = (paths, abs) => posix(path.relative(paths.root, abs));
const PDF = 'all.pdf';

/** Release labels along the chain, root first (a release without its own label inherits its base's, as in loadRelease). */
async function chainLabels(paths) {
  const labels = [];
  for (const name of paths.chain) {
    const file = path.join(paths.root, 'definitions', name, 'release.yaml');
    const meta = existsSync(file) ? parse(await readFile(file, 'utf8')) ?? {} : {};
    labels.push(meta.label ?? labels.at(-1) ?? meta.name ?? name);
  }
  return labels;
}

/** The what's-new page of a release with a base: the merged base release and seed compared with this one. */
async function baseComparison(paths, release, seed, tableConfig) {
  const baseRelease = await loadRelease(path.join(path.dirname(paths.definitions), release.base));
  const baseSeed = await readSeed(paths.seedRoot, baseRelease.chain);
  return whatsNewPage(baseRelease, release, baseSeed, seed, tableConfig);
}

export async function buildDocs(paths) {
  const errors = [];
  const release = await loadRelease(paths.definitions);
  const requirements = await loadRequirements(paths.requirements);
  const planted = await loadPlanted(paths.planted);
  let testCases = [];
  if (existsSync(paths.testCases)) testCases = parseTestCases(await readFile(paths.testCases, 'utf8'));
  else errors.push(`test cases file ${rel(paths, paths.testCases)} not found`);
  const links = checkLinks({ release, requirements, planted, testCases });
  errors.push(...links.errors);

  const seed = await readSeed(paths.seedRoot, paths.seedChain);
  const spec = specPage(release, requirements, seed, await chainLabels(paths));
  const guides = guidePages(release, seed);
  const procs = await processPages(release, paths.docsSrc.map((d) => path.join(d, 'processes')));
  errors.push(...procs.errors);
  const codeTables = resolveDocsSrc(paths, 'code-tables.yaml');
  const tableConfig = codeTables ? parse(await readFile(codeTables, 'utf8')) : { tables: [] };
  const tables = codeTablesPage(release, seed, tableConfig);
  errors.push(...tables.errors);

  const whatsNew = release.base ? [await baseComparison(paths, release, seed, tableConfig)] : [];

  const body = [...whatsNew, spec, ...guides, ...procs.pages, tables.page];
  const index = indexPage(release, body);
  const pages = [index, ...body];
  const html = toHtml(pages, { title: index.title });

  const outRel = rel(paths, paths.out);
  const keyRel = rel(paths, paths.answerKey);
  const files = new Map();
  for (const p of pages) files.set(`${outRel}/${p.path}`, toMarkdown(p));
  files.set(`${outRel}/all.html`, html);
  const key = traceabilityFiles({ release, requirements, planted, trace: links.trace });
  files.set(`${keyRel}/traceability.md`, key.md);
  files.set(`${keyRel}/traceability.csv`, key.csv);
  return { files, html, errors: [...new Set(errors)].sort(cmp) };
}

async function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

async function pruneEmpty(dir) {
  if (!existsSync(dir)) return;
  for (const e of await readdir(dir, { withFileTypes: true })) if (e.isDirectory()) await pruneEmpty(path.join(dir, e.name));
  if (!(await readdir(dir)).length) await rmdir(dir);
}

/** Files under the output folder that no longer belong (the PDF is managed separately). */
async function extras(paths, files) {
  const out = (await walk(paths.out)).filter((f) => path.basename(f) !== PDF || path.dirname(f) !== paths.out);
  return out.filter((f) => !files.has(rel(paths, f)));
}

export async function writeDocs(paths, files, pdf) {
  for (const [r, text] of files) {
    const abs = path.join(paths.root, r);
    await mkdir(path.dirname(abs), { recursive: true });
    await writeFile(abs, text);
  }
  if (pdf) await writeFile(path.join(paths.out, PDF), pdf);
  for (const f of await extras(paths, files)) await rm(f);
  for (const f of await walk(paths.answerKey)) {
    if (/^traceability\./.test(path.basename(f)) && !files.has(rel(paths, f))) await rm(f);
  }
  await pruneEmpty(paths.out);
}

export async function diffDocs(paths, files) {
  const lines = [];
  for (const [r, text] of files) {
    const abs = path.join(paths.root, r);
    if (!existsSync(abs)) lines.push(`missing: ${r}`);
    else if ((await readFile(abs, 'utf8')) !== text) lines.push(`out of date: ${r}`);
  }
  for (const f of await extras(paths, files)) lines.push(`extra: ${rel(paths, f)}`);
  return lines.sort(cmp);
}
