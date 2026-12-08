// Command-bar parser: pure function, no side effects.
const INVALID = Object.freeze({ type: 'INVALID', text: 'INVALID APPLICATION/COMMAND' });
const FNS = new Set(['I', 'A', 'S', 'D', 'R', 'V', 'E', 'L', 'H']);
const OPS = new Set(['EQ', 'NE', 'GT', 'GE', 'LT', 'LE', 'LK', 'RG']);
const NAME_RE = /^[A-Z][A-Z0-9.]*$/;
const ID_RE = /^[A-Z0-9][A-Z0-9./_-]*$/;

const invalid = () => ({ ...INVALID });

function parseEnq(tokens) {
  const name = tokens[1]?.toUpperCase();
  if (!name || !NAME_RE.test(name)) return invalid();
  const rest = tokens.slice(2);
  const cmd = { type: 'ENQ', name, criteria: [], last: false, none: false };
  if (rest.length === 1 && ['LAST', 'NONE'].includes(rest[0].toUpperCase())) {
    cmd[rest[0].toUpperCase().toLowerCase()] = true;
    return cmd;
  }
  let i = 0;
  while (i < rest.length) {
    const field = rest[i].toUpperCase();
    const op = rest[i + 1]?.toUpperCase();
    if ((field !== '@ID' && !NAME_RE.test(field)) || !OPS.has(op)) return invalid();
    const need = op === 'RG' ? 2 : 1;
    const vals = rest.slice(i + 2, i + 2 + need);
    if (vals.length < need) return invalid();
    cmd.criteria.push({ field, op, value: vals.join(' ') });
    i += 2 + need;
  }
  return cmd;
}

function parseApp(tokens) {
  const [head, ...rest] = tokens;
  const parts = head.toUpperCase().split(',');
  if (parts.length > 2) return invalid();
  const [app, ver] = parts;
  if (!NAME_RE.test(app)) return invalid();
  let version = null;
  if (parts.length === 2) {
    if (!NAME_RE.test(ver)) return invalid();
    version = ver;
  }
  let fn = null;
  let idTok = null;
  if (rest.length > 2) return invalid();
  if (rest.length >= 1) {
    const t = rest[0].toUpperCase();
    if (t.length === 1 && /[A-Z]/.test(t)) {
      if (!FNS.has(t)) return invalid();
      fn = t;
      idTok = rest[1]?.toUpperCase() ?? null;
    } else {
      if (rest.length === 2) return invalid();
      idTok = t;
    }
  }
  let id = null;
  let newId = false;
  if (idTok !== null) {
    if (idTok === 'F3') newId = true;
    else if (ID_RE.test(idTok)) id = idTok;
    else return invalid();
  }
  if (fn === null) fn = id !== null || newId ? 'I' : 'S';
  return { type: 'APP', app, version, fn, id, newId };
}

export function parseCommand(input) {
  if (typeof input !== 'string') return invalid();
  const tokens = input.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return invalid();
  const head = tokens[0].toUpperCase();
  if (head.startsWith('?')) {
    const name = head.slice(1);
    return tokens.length === 1 && NAME_RE.test(name) ? { type: 'MENU', name } : invalid();
  }
  if (head === 'ENQ' || head === 'QUERY') return parseEnq(tokens);
  if (head === 'COS') {
    const name = tokens[1]?.toUpperCase();
    return tokens.length === 2 && NAME_RE.test(name) ? { type: 'COS', name } : invalid();
  }
  return parseApp(tokens);
}
