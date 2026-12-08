// Cookie sessions kept in memory. A server restart forgets every session (stale cookie → sign in).
import { randomUUID } from 'node:crypto';

export const COOKIE = 'T24SESSION';
export const IDLE_MS = 30 * 60 * 1000;
const sessions = new Map(); // id → { data, seen }

function cookieValue(req, name) {
  for (const part of String(req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) {
      try { return decodeURIComponent(part.slice(i + 1).trim()); } catch { return null; }
    }
  }
  return null;
}

// Returns the session data (and refreshes its idle timer), or null when missing or idle too long.
export function getSession(req, now = Date.now()) {
  const id = cookieValue(req, COOKIE);
  const s = id && sessions.get(id);
  if (!s) return null;
  if (now - s.seen > IDLE_MS) {
    sessions.delete(id);
    return null;
  }
  s.seen = now;
  return s.data;
}

// cookiePath scopes the cookie (routes pass /<release>/, so each release keeps its own session).
export function createSession(res, data, now = Date.now(), cookiePath = '/') {
  const id = randomUUID();
  sessions.set(id, { data, seen: now });
  res.cookie(COOKIE, id, { httpOnly: true, sameSite: 'lax', path: cookiePath });
  return data;
}

export function destroySession(req, res, cookiePath = '/') {
  const id = cookieValue(req, COOKIE);
  const s = id && sessions.get(id);
  if (id) sessions.delete(id);
  res.clearCookie(COOKIE, { path: cookiePath });
  return s?.data ?? null;
}
