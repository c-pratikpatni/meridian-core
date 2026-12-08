// ACCOUNT,CORP hooks: the titles default from the customer.
const blank = (v) => v === undefined || v === null || String(v).trim() === '';
const first = (v) => (Array.isArray(v) ? v[0] : v);

// ACCOUNT.TITLE.1 and SHORT.TITLE default from the customer's NAME.1 / SHORT.NAME when blank.
function defaults(rec, ctx) {
  if (blank(rec.CUSTOMER)) return rec;
  const customer = ctx.store.get('CUSTOMER', 'LIVE', String(rec.CUSTOMER).trim().toUpperCase());
  if (!customer) return rec;
  const r = { ...rec };
  if (blank(r['ACCOUNT.TITLE.1'])) r['ACCOUNT.TITLE.1'] = first(customer['NAME.1']) ?? '';
  if (blank(r['SHORT.TITLE'])) r['SHORT.TITLE'] = first(customer['SHORT.NAME']) ?? '';
  return r;
}

export default { defaults };
