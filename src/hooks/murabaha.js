// Murabaha hooks, one module for all the steps: each hook runs the logic of the application on
// screen (ctx.appDef.application). Rules in the YAML name checks as murabaha.<check>.
// IS.ASSET.REQUEST (murabaha-request.js), IS.ASSET.PURCHASE (murabaha-purchase.js) and
// IS.MURABAHA.SALE (murabaha-sale.js); the sale creates the see-only ISLAMIC.FINANCE.
import request from './murabaha-request.js';
import purchase from './murabaha-purchase.js';
import sale from './murabaha-sale.js';

export { schedule, pipeline } from './murabaha-enquiry.js';

const STEPS = { 'IS.ASSET.REQUEST': request, 'IS.ASSET.PURCHASE': purchase, 'IS.MURABAHA.SALE': sale };
const step = (ctx) => STEPS[ctx.appDef?.application];

const checks = { ...request.checks, ...purchase.checks, ...sale.checks };

export default {
  defaults: (rec, ctx) => step(ctx)?.defaults?.(rec, ctx),
  derive: (rec, ctx) => step(ctx)?.derive?.(rec, ctx),
  checks,
  onCommit: (ctx, rec) => step(ctx)?.onCommit?.(ctx, rec),
  afterAuthorise: (ctx, rec) => step(ctx)?.afterAuthorise?.(ctx, rec),
  beforeAmend: (ctx, live) => step(ctx)?.beforeAmend?.(ctx, live),
};
