// Builds the engine Ctx for a request (see src/engine/lifecycle.js). Every route that calls the
// engine uses this one helper.
// Returns null when the session's user or company no longer exists (e.g. after a re-seed).
export function buildCtx(req) {
  const { release, store } = req.rel;
  const session = req.session;
  const user = store.get('USER', 'LIVE', session.userId);
  const company = store.get('COMPANY', 'LIVE', session.company);
  if (!user || !company) return null;
  return {
    store,
    release,
    today: store.today(),
    hostToday: store.getSystem('HOST.DATE') ?? store.today(),
    user: { id: session.userId, role: user['ROLE.TYPE'], company: session.company, name: user['USER.NAME'] },
    company: {
      id: session.company,
      name: company.NAME,
      mnemonic: company.MNEMONIC,
      islamic: company.ISLAMIC === 'Y',
    },
    fault: (id, appDef) => req.rel.faults.check(id, appDef),
  };
}
