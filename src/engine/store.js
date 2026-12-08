import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function openStore(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS records(app TEXT, file TEXT, id TEXT, data TEXT, PRIMARY KEY(app, file, id));
    CREATE TABLE IF NOT EXISTS sequences(key TEXT PRIMARY KEY, value INTEGER);
    CREATE TABLE IF NOT EXISTS system(key TEXT PRIMARY KEY, value TEXT);
  `);
  const q = {
    get: db.prepare('SELECT data FROM records WHERE app=? AND file=? AND id=?'),
    put: db.prepare('INSERT OR REPLACE INTO records(app,file,id,data) VALUES(?,?,?,?)'),
    remove: db.prepare('DELETE FROM records WHERE app=? AND file=? AND id=?'),
    list: db.prepare('SELECT id, data FROM records WHERE app=? AND file=? ORDER BY id'),
    seqGet: db.prepare('SELECT value FROM sequences WHERE key=?'),
    seqSet: db.prepare('INSERT OR REPLACE INTO sequences(key,value) VALUES(?,?)'),
    sysGet: db.prepare('SELECT value FROM system WHERE key=?'),
    sysSet: db.prepare('INSERT OR REPLACE INTO system(key,value) VALUES(?,?)'),
  };
  let depth = 0;

  const store = {
    get(app, file, id) {
      const row = q.get.get(app, file, String(id));
      return row ? JSON.parse(row.data) : null;
    },
    put(app, file, id, rec) { q.put.run(app, file, String(id), JSON.stringify(rec)); },
    remove(app, file, id) { q.remove.run(app, file, String(id)); },
    list(app, file) {
      return q.list.all(app, file).map(r => ({ id: r.id, rec: JSON.parse(r.data) }));
    },
    nextSeq(key, start = 1) {
      return store.transaction(() => {
        const row = q.seqGet.get(key);
        const value = row ? row.value + 1 : start;
        q.seqSet.run(key, value);
        return value;
      });
    },
    // Sets the stored (last used) value, so the next nextSeq(key) returns value + 1.
    setSequence(key, value) { q.seqSet.run(key, Number(value)); },
    getSystem(key) {
      const row = q.sysGet.get(key);
      return row ? row.value : null;
    },
    setSystem(key, value) { q.sysSet.run(key, String(value)); },
    today() { return store.getSystem('TODAY'); },
    transaction(fn) {
      if (depth > 0) return fn();
      db.exec('BEGIN');
      depth++;
      try {
        const result = fn();
        db.exec('COMMIT');
        return result;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      } finally {
        depth--;
      }
    },
    wipe() {
      db.exec('DELETE FROM records; DELETE FROM sequences; DELETE FROM system;');
    },
  };
  return store;
}
