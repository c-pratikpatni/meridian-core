import { parseT24Date } from './dates.js';
import { makeMsg } from './validator.js';

const registry = new Map();

export function registerCheck(name, check) { registry.set(name, check); }
export function getCheck(name) { return registry.get(name); }

const blank = (v) => v === undefined || v === null || String(v).trim() === '';
const fieldOf = (ctx, name) => ctx.appDef.fields.get(name) ?? null;
export const linkOf = (fd) => fd?.linkLabel ?? fd?.label?.toUpperCase();

// Message for a rule: the rule's full text (error/override) if present, else the short text after LINK.
function ruleMsg(fd, rule, shortText) {
  const full = rule.override ?? rule.error;
  if (full) return makeMsg(fd, full, { override: rule.override != null, senior: rule.senior });
  const m = { field: fd?.name, text: shortText };
  if (fd) m.link = linkOf(fd);
  return m;
}

// Short message text of each built-in check (the text after the field's LINK label). Shared by the
// run-time checks and the documentation generator, which show the same wording.
export const TEXT = {
  minLength: 'TOO FEW CHARACTERS',
  maxLength: 'TOO MANY CHARACTERS',
  firstAlpha: 'FIRST CHARACTER MUST BE ALPHA',
  unique: 'ALREADY EXISTS',
  notFuture: 'DATE CANNOT BE IN THE FUTURE',
  notBeforeToday: 'DATE CANNOT BE IN THE PAST',
  min: 'BELOW MINIMUM',
  beforeToday: 'DATE IS IN THE PAST',
  bothOrNeither: 'INPUT MISSING',
};
// A field named for people: its screen label with the field name, e.g. 'Interest Rate (INTEREST.RATE)'.
export const fieldRef = (appDef, name) => {
  const label = appDef?.fields?.get(name)?.label;
  return label ? `${label} (${name})` : name;
};
const afterText = (rule, appDef) => 'MUST BE AFTER ' + (linkOf(appDef.fields.get(rule.than)) ?? rule.than);

const values = (v) => (Array.isArray(v) ? v : [v]).filter((x) => !blank(x));

registerCheck('minLength', {
  text: TEXT.minLength,
  run(rec, rule, ctx) {
    const v = rec[rule.field];
    return !blank(v) && String(v).length < rule.n ? ruleMsg(fieldOf(ctx, rule.field), rule, TEXT.minLength) : null;
  },
  describe: (rule) => `Must be at least ${rule.n} characters`,
});
registerCheck('maxLength', {
  text: TEXT.maxLength,
  run(rec, rule, ctx) {
    const v = rec[rule.field];
    return !blank(v) && String(v).length > rule.n ? ruleMsg(fieldOf(ctx, rule.field), rule, TEXT.maxLength) : null;
  },
  describe: (rule) => `Must be at most ${rule.n} characters`,
});
registerCheck('firstAlpha', {
  text: TEXT.firstAlpha,
  run(rec, rule, ctx) {
    const v = rec[rule.field];
    return !blank(v) && !/^[A-Za-z]/.test(String(v)) ? ruleMsg(fieldOf(ctx, rule.field), rule, TEXT.firstAlpha) : null;
  },
  describe: () => 'First character must be a letter',
});
registerCheck('unique', {
  text: TEXT.unique,
  run(rec, rule, ctx) {
    const v = rec[rule.field];
    if (blank(v)) return null;
    const norm = (x) => (rule.caseInsensitive ? String(x).toUpperCase() : String(x));
    const mine = norm(v);
    for (const file of ['LIVE', 'NAU']) {
      for (const { id, rec: other } of ctx.store.list(ctx.appDef.application, file)) {
        if (String(id) === String(ctx.recordId)) continue;
        if (values(other[rule.field]).some((x) => norm(x) === mine)) {
          return ruleMsg(fieldOf(ctx, rule.field), rule, TEXT.unique);
        }
      }
    }
    return null;
  },
  describe: (rule) => `Must be unique across the application${rule.caseInsensitive ? ' (case-insensitive)' : ''}`,
});
registerCheck('notFuture', {
  text: TEXT.notFuture,
  run(rec, rule, ctx) {
    const v = rec[rule.field];
    return !blank(v) && parseT24Date(v) && v > ctx.today ? ruleMsg(fieldOf(ctx, rule.field), rule, TEXT.notFuture) : null;
  },
  describe: () => 'Date cannot be in the future',
});
registerCheck('notBeforeToday', {
  text: TEXT.notBeforeToday,
  run(rec, rule, ctx) {
    const v = rec[rule.field];
    const today = ctx.fault?.('F2', ctx.appDef) ? ctx.hostToday : ctx.today; // F2: planted bug uses the host date, not the business date
    return !blank(v) && parseT24Date(v) && v < today ? ruleMsg(fieldOf(ctx, rule.field), rule, TEXT.notBeforeToday) : null;
  },
  describe: () => 'Date cannot be before today',
});
registerCheck('min', {
  text: TEXT.min,
  run(rec, rule, ctx) {
    const v = rec[rule.field];
    return !blank(v) && Number(v) < rule.value ? ruleMsg(fieldOf(ctx, rule.field), rule, TEXT.min) : null;
  },
  describe: (rule) => `Must be at least ${rule.value}`,
});
registerCheck('after', {
  text: afterText,
  run(rec, rule, ctx) {
    const a = rec[rule.field], b = rec[rule.than];
    if (blank(a) || blank(b) || !parseT24Date(a) || !parseT24Date(b)) return null;
    return a <= b ? ruleMsg(fieldOf(ctx, rule.field), rule, afterText(rule, ctx.appDef)) : null;
  },
  describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} must be after ${fieldRef(appDef, rule.than)}`,
});
registerCheck('beforeToday', {
  text: TEXT.beforeToday,
  run(rec, rule, ctx) {
    const v = rec[rule.field];
    return !blank(v) && parseT24Date(v) && v < ctx.today ? ruleMsg(fieldOf(ctx, rule.field), rule, TEXT.beforeToday) : null;
  },
  describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} is in the past (${rule.override ? 'override' : 'error'})`,
});
registerCheck('bothOrNeither', {
  text: TEXT.bothOrNeither,
  messageFields: (rule) => [rule.field, rule.other],
  run(rec, rule, ctx) {
    const a = blank(rec[rule.field]), b = blank(rec[rule.other]);
    if (a === b) return null;
    const missing = a ? rule.field : rule.other;
    return ruleMsg(fieldOf(ctx, missing), rule.error ? rule : { ...rule, error: undefined }, TEXT.bothOrNeither);
  },
  describe: (rule, appDef) => `${fieldRef(appDef, rule.field)} and ${fieldRef(appDef, rule.other)} must both be entered or both left blank`,
});
