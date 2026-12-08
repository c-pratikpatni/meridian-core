// All /:release/servlet/BrowserServlet routes and the admin routes.
import express from 'express';
import { timingSafeEqual } from 'node:crypto';
import { page, topRedirect } from './html.js';
import { getSession, createSession, destroySession } from './sessions.js';
import { buildCtx } from './context.js';
import { renderLogin } from './render/login.js';
import { renderFrameset, renderBanner, renderMenu, renderHome } from './render/frames.js';
import { releaseAll, resetLocks } from '../engine/locks.js';
import { seedRelease } from '../engine/seed.js';
import { T24Error } from '../engine/errors.js';
import { parseT24Date } from '../engine/dates.js';
import { parseCommand } from '../engine/commands.js';
import { one, runCommand, runAction, enquiryRequest, lookupPage } from './actions.js';

export { buildCtx };

const SERVLET = '/servlet/BrowserServlet';
const asList = (v) => (Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v]);

export function servletPath(config, releaseName) {
  return `${config.baseUrl}/${releaseName}${SERVLET}`;
}

// Each release has its own session cookie (path /<release>/), so signing in to one release
// leaves a session in the other release of the same browser alone.
const cookiePath = (req) => `${req.base}/${req.rel.release.name}/`;

// Attaches req.session and req.ctx when the browser holds a live session for this release.
function loadSession(req) {
  const s = getSession(req);
  if (!s || s.release !== req.rel.release.name) return false;
  req.session = s;
  req.ctx = buildCtx(req);
  return Boolean(req.ctx);
}

function requireSession(req, res, next) {
  if (loadSession(req)) return next();
  res.type('html').send(topRedirect(req.R));
}

// Admin routes need X-Admin-Token equal to ADMIN_TOKEN; with no (or an empty) ADMIN_TOKEN they are off.
function adminOnly(req, res, next) {
  const expected = Buffer.from(String(req.app.locals.config.adminToken ?? ''));
  if (!expected.length) return res.status(403).json({ ok: false, error: 'ADMIN DISABLED' });
  const given = Buffer.from(String(req.get('X-Admin-Token') ?? ''));
  if (given.length && given.length === expected.length && timingSafeEqual(given, expected)) return next();
  res.status(403).json({ ok: false, error: 'ADMIN TOKEN REQUIRED' });
}

function userCompanies(ctx) {
  const user = ctx.store.get('USER', 'LIVE', ctx.user.id);
  return asList(user?.COMPANIES).filter((id) => ctx.store.get('COMPANY', 'LIVE', id));
}

export function releaseRouter() {
  const r = express.Router({ mergeParams: true });
  r.use(express.urlencoded({ extended: false }));
  r.use(express.json());

  r.use((req, res, next) => {
    const rel = req.app.locals.releases.get(req.params.release);
    if (!rel) return res.status(404).type('text').send('UNKNOWN RELEASE');
    req.rel = rel;
    req.base = req.app.locals.config.baseUrl;
    req.R = servletPath(req.app.locals.config, rel.release.name);
    next();
  });

  const login = (req, extra = {}) => renderLogin({
    R: req.R, base: req.base, bankName: req.rel.release.bankName, releaseLabel: req.rel.release.label, ...extra,
  });

  r.get(SERVLET, (req, res) => {
    res.type('html').send(loadSession(req) ? renderFrameset({ R: req.R }) : login(req));
  });

  r.post(`${SERVLET}/signon`, (req, res) => {
    const name = String(req.body?.signOnName ?? '');
    const password = String(req.body?.password ?? '');
    const { store, release } = req.rel;
    const user = name ? store.get('USER', 'LIVE', name) : null;
    const ok = user && user.PASSWORD !== undefined && String(user.PASSWORD) === password
      && store.get('COMPANY', 'LIVE', user.COMPANY);
    if (!ok) return res.type('html').send(login(req, { error: 'SECURITY VIOLATION', signOnName: name }));
    const old = destroySession(req, res, cookiePath(req));
    if (old?.userId) releaseAll(old.userId, release.name);
    createSession(res, { release: release.name, userId: name, company: user.COMPANY }, Date.now(), cookiePath(req));
    res.redirect(303, req.R);
  });

  r.get(`${SERVLET}/signoff`, (req, res) => {
    const s = destroySession(req, res, cookiePath(req));
    if (s?.userId) releaseAll(s.userId, req.rel.release.name);
    res.redirect(303, req.R);
  });

  r.use(`${SERVLET}/`, requireSession);

  r.get(`${SERVLET}/banner`, (req, res) => {
    const { store } = req.rel;
    const companies = userCompanies(req.ctx).map((id) => {
      const c = store.get('COMPANY', 'LIVE', id);
      return { id, name: c.NAME, mnemonic: c.MNEMONIC };
    });
    res.type('html').send(renderBanner({ R: req.R, base: req.base, ctx: req.ctx, companies }));
  });

  r.get(`${SERVLET}/menu`, (req, res) => {
    res.type('html').send(renderMenu({ R: req.R, base: req.base, release: req.rel.release }));
  });

  r.get(`${SERVLET}/home`, (req, res) => {
    res.type('html').send(renderHome({ base: req.base }));
  });

  r.post(`${SERVLET}/company`, (req, res) => {
    const company = String(req.body?.company ?? '');
    if (userCompanies(req.ctx).includes(company)) req.session.company = company;
    res.redirect(303, req.R);
  });

  // Runs a command-line command in the main frame. The ID prompt's Edit/View buttons send
  // app + fn + transactionId instead of cmd. The user leaves any record they had open.
  r.get(`${SERVLET}/command`, (req, res) => {
    releaseAll(req.ctx.user.id, req.rel.release.name);
    let text = req.query.cmd;
    if (text === undefined && req.query.app !== undefined) {
      text = [one(req.query.app), one(req.query.fn), one(req.query.transactionId)].map((x) => x.trim()).filter(Boolean).join(' ');
    }
    res.type('html').send(runCommand(req, parseCommand(one(text))));
  });

  r.post(`${SERVLET}/contract`, (req, res) => {
    res.type('html').send(runAction(req));
  });

  // Enquiry selection/results and paging. Unlike /command it keeps the user's record locks.
  r.get(`${SERVLET}/enquiry`, (req, res) => {
    res.type('html').send(enquiryRequest(req));
  });

  // Lookup popup over the LIVE file of ?app. Must not go through /command: the opener holds a lock.
  r.get(`${SERVLET}/lookup`, (req, res) => {
    res.type('html').send(lookupPage(req));
  });

  r.post('/admin/reset', adminOnly, (req, res) => {
    const { store, release } = req.rel;
    seedRelease(store, release, req.app.locals.seedDir);
    resetLocks(release.name);
    res.json({ ok: true });
  });

  r.get('/admin/faults', adminOnly, (req, res) => {
    const { faults } = req.rel;
    res.json({ ok: true, faults: faults.active(), known: faults.known() });
  });

  // Needs a `faults` key ({"faults":"none"} switches all off); a body without one (e.g. JSON sent
  // without Content-Type: application/json) changes nothing.
  r.post('/admin/faults', adminOnly, (req, res) => {
    if (req.body?.faults === undefined || req.body.faults === null) {
      return res.status(400).json({ ok: false, error: 'FAULTS REQUIRED' });
    }
    try {
      res.json({ ok: true, faults: req.rel.faults.set(String(req.body?.faults ?? '')) });
    } catch (e) {
      if (!(e instanceof T24Error)) throw e;
      res.status(400).json({ ok: false, error: e.message });
    }
  });

  r.post('/admin/date', adminOnly, (req, res) => {
    const date = parseT24Date(req.body?.date);
    if (!date) return res.status(400).json({ ok: false, error: 'INVALID DATE' });
    req.rel.store.setSystem('TODAY', date);
    res.json({ ok: true });
  });

  r.use(`${SERVLET}/`, (req, res) => {
    res.status(404).type('html').send(page({
      title: 'Meridian Core', base: req.base, bodyClass: 'main',
      body: '<div class="notice error">PAGE NOT FOUND</div>',
    }));
  });

  return r;
}
