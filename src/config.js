// Runtime configuration from environment variables.
export function loadConfig(env = process.env) {
  return {
    host: env.HOST ?? '0.0.0.0',
    port: Number(env.PORT ?? 9089),
    baseUrl: (env.BASE_URL ?? '').replace(/\/+$/, ''),
    // No built-in default: the admin routes are disabled unless ADMIN_TOKEN is set (non-empty).
    adminToken: env.ADMIN_TOKEN ?? '',
    dataDir: env.DATA_DIR ?? './data',
    // Library default is 'none'; `npm start` (src/main.js) defaults to 'all' for the demo.
    faults: env.FAULTS ?? 'none',
    // The release `/` opens. Empty: the newest release (the last release directory in sort order).
    defaultRelease: env.DEFAULT_RELEASE ?? '',
  };
}
