// Checks that requirements, rules, screens, the release and test cases point at each other correctly.
import { listRules, menuApps, reqList } from './rules.js';

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export function checkLinks({ release, requirements, planted, testCases }) {
  const errors = [];
  const known = requirements.byId;
  const byReq = new Map();
  const slot = (id) => {
    if (!byReq.has(id)) byReq.set(id, { rules: [], fields: [], apps: [], release: false, testCases: [] });
    return byReq.get(id);
  };
  for (const id of known.keys()) slot(id);
  const ref = (id, where, bucket) => {
    if (!known.has(id)) errors.push(`unknown requirement ${id} referenced by ${where}`);
    else bucket(slot(id));
  };

  const orphans = [];
  const ruleKeys = new Set();
  for (const appDef of [...release.apps.values()].sort((a, b) => cmp(a.key, b.key))) {
    for (const id of reqList(appDef.reqs)) ref(id, `${appDef.key} reqs`, (s) => s.apps.push(appDef.key));
    for (const fd of appDef.fields.values()) {
      for (const id of reqList(fd.req)) ref(id, `${appDef.key} field ${fd.name}`, (s) => s.fields.push({ appKey: appDef.key, field: fd.name }));
    }
    for (const entry of listRules(appDef)) {
      ruleKeys.add(entry.key);
      const reqs = reqList(entry.rule.req);
      const full = { ...entry, reqs };
      if (!reqs.length) orphans.push(full);
      for (const id of reqs) ref(id, entry.key, (s) => s.rules.push(full));
    }
  }
  for (const id of reqList(release.reqs)) ref(id, 'release reqs', (s) => { s.release = true; });
  for (const tc of testCases) {
    if (tc.reqs === null) errors.push(`test case ${tc.id} has no Requirements line`);
    else for (const id of tc.reqs) ref(id, `test case ${tc.id}`, (s) => s.testCases.push(tc.id));
  }
  for (const key of menuApps(release).keys()) {
    if (!reqList(release.apps.get(key).reqs).length) errors.push(`screen ${key} has no reqs`);
  }

  const items = planted.items;
  const untracedOk = new Set();
  const orphanOk = new Set();
  for (const it of items) {
    for (const id of it.reqs) if (!known.has(id)) errors.push(`unknown requirement ${id} referenced by planted ${it.id}`);
    if (it.kind === 'untraced-requirement') for (const id of it.reqs) untracedOk.add(id);
    if (it.kind === 'orphan-rule' && it.rule) orphanOk.add(it.rule);
  }

  const traced = (s) => s.rules.length || s.fields.length || s.apps.length || s.release;
  for (const id of known.keys()) {
    if (!traced(byReq.get(id)) && !untracedOk.has(id)) errors.push(`untraced requirement ${id}`);
  }
  for (const o of orphans) if (!orphanOk.has(o.key)) errors.push(`orphan rule ${o.key}`);

  for (const it of items) {
    if (it.kind === 'untraced-requirement') {
      for (const id of it.reqs) if (known.has(id) && traced(byReq.get(id))) errors.push(`planted ${it.id}: ${id} is traced`);
    }
    if (it.kind === 'orphan-rule' && it.rule) {
      if (!ruleKeys.has(it.rule)) errors.push(`planted ${it.id}: unknown rule ${it.rule}`);
      else if (!orphans.some((o) => o.key === it.rule)) errors.push(`planted ${it.id}: rule ${it.rule} has a req`);
    }
  }

  return { errors: [...requirements.errors, ...planted.errors, ...[...new Set(errors)].sort(cmp)], trace: { byReq, orphans } };
}
