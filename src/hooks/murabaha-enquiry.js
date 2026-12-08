// Computed Murabaha enquiries: MURABAHA.SCHEDULE (`compute: murabaha.schedule`) and MURABAHA.PIPELINE
// (`compute: murabaha.pipeline`), exported from murabaha.js.
import { displayDate } from '../engine/dates.js';
import { T24Error } from '../engine/errors.js';
import { decimalsOf } from './limit.js';
import { murabahaTerms } from './murabaha-schedule.js';

const text = (v) => String(v ?? '').trim();
const FINANCE = 'ISLAMIC.FINANCE';
const REQUEST = 'IS.ASSET.REQUEST';
const PURCHASE = 'IS.ASSET.PURCHASE';
const SALE = 'IS.MURABAHA.SALE';

/** schedule(ctx, criteria) → {rows}: the repayment schedule of a LIVE finance, from its stored terms. */
export function schedule(ctx, criteria) {
  const id = text(criteria.find((c) => c.field === '@ID')?.value).toUpperCase();
  const f = ctx.store.get(FINANCE, 'LIVE', id);
  if (!f) throw new T24Error('RECORD NOT FOUND');
  const terms = murabahaTerms({
    financed: f['FINANCED.AMOUNT'],
    method: f['PROFIT.METHOD'],
    rate: f['PROFIT.RATE'],
    tenor: f.TENOR,
    frequency: f['REPAYMENT.FREQ'],
    firstRepay: f['FIRST.REPAY.DATE'],
    decimals: decimalsOf(ctx.store, f.CURRENCY),
  });
  const rows = (terms?.rows ?? []).map((r) => ({
    id: String(r.no),
    cells: [String(r.no), displayDate(r.date), r.principal, r.profit, r.instalment, r.outstanding],
  }));
  return { rows };
}

// A record of the application, the authorised one unless an unauthorised version is waiting (NAU wins).
function records(store, application) {
  const map = new Map(store.list(application, 'LIVE').map(({ id, rec }) => [id, { rec, nau: false }]));
  for (const { id, rec } of store.list(application, 'NAU')) map.set(id, { rec, nau: true });
  return map;
}

function stageOf(request, purchase, sale) {
  if (request.nau) return 'REQUEST UNAUTHORISED';
  if (!purchase) return 'REQUESTED';
  if (purchase.nau) return 'PURCHASE UNAUTHORISED';
  if (!sale) return 'PURCHASED';
  return sale.nau ? 'SALE UNAUTHORISED' : 'FINANCED';
}

/** pipeline(ctx, criteria) → {rows}: every asset request with the stage its records have reached. */
export function pipeline(ctx, criteria) {
  const tests = [];
  for (const c of criteria) {
    const name = text(c.field).toUpperCase();
    if (text(c.value) === '') continue; // a blank criterion filters nothing
    if (name !== 'CUSTOMER' && name !== '@ID') throw new T24Error(`${name} INVALID FIELD`);
    if (text(c.op ?? 'EQ').toUpperCase() !== 'EQ') throw new T24Error(`${name} INVALID FIELD`);
    const want = text(c.value).toUpperCase();
    tests.push((id, rec) => (name === '@ID' ? id : text(rec.CUSTOMER)).toUpperCase() === want);
  }
  const requests = records(ctx.store, REQUEST);
  const purchases = [...records(ctx.store, PURCHASE)].map(([id, p]) => ({ id, ...p }));
  const sales = [...records(ctx.store, SALE)].map(([id, s]) => ({ id, ...s }));
  const rows = [...requests]
    .filter(([id, r]) => tests.every((t) => t(id, r.rec)))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([id, request]) => {
      const purchase = purchases.find((p) => text(p.rec['ASSET.REQUEST']) === id);
      const sale = purchase && sales.find((s) => text(s.rec['ASSET.PURCHASE']) === purchase.id);
      const r = request.rec;
      return {
        id,
        cells: [id, text(r.CUSTOMER), text(r['ASSET.TYPE']), text(r.CURRENCY), text(r['ASSET.VALUE']),
          purchase?.id ?? '', sale?.id ?? '', sale && !sale.nau ? text(sale.rec['FINANCE.REF']) : '', stageOf(request, purchase, sale)],
        status: r['RECORD.STATUS'] ?? null,
      };
    });
  return { rows };
}
