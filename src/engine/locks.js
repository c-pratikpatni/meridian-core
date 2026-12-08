import { T24Error } from './errors.js';

// In-memory record locks (single process), kept per release: every release has its own database
// and the same ids, so a lock in one release never blocks the other. `scope` is the release name
// (ctx.release.name); '' when a caller has none. A lock expires 30 minutes after it was last taken.
export const LOCK_TTL_MS = 30 * 60 * 1000;
const scopes = new Map(); // scope → Map(`${app}|${id}` → { userId, at })

const keyOf = (app, id) => `${app}|${id}`;
const locksOf = (scope = '') => {
  let m = scopes.get(scope);
  if (!m) scopes.set(scope, m = new Map());
  return m;
};

/** The lock scope of an engine ctx: its release's name. */
export const scopeOf = (ctx) => ctx?.release?.name ?? '';

export function acquire(app, id, userId, scope = '') {
  const locks = locksOf(scope);
  const key = keyOf(app, id);
  const held = locks.get(key);
  if (held && held.userId !== userId && Date.now() - held.at < LOCK_TTL_MS) {
    throw new T24Error(`RECORD LOCKED BY ${held.userId}`);
  }
  locks.set(key, { userId, at: Date.now() });
}

export function release(app, id, userId, scope = '') {
  const locks = locksOf(scope);
  const key = keyOf(app, id);
  if (locks.get(key)?.userId === userId) locks.delete(key);
}

/** Drops every lock userId holds in one release; with no scope (tests), in every release. */
export function releaseAll(userId, scope) {
  for (const [s, locks] of scopes) {
    if (scope !== undefined && s !== scope) continue;
    for (const [key, l] of locks) if (l.userId === userId) locks.delete(key);
  }
}

/** Drops every lock of one release; with no scope (tests), of every release. */
export function resetLocks(scope) {
  if (scope === undefined) scopes.clear();
  else scopes.delete(scope);
}
