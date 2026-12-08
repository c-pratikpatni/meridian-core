// npm run start:walkthrough: starts the app like npm start, but with every switchable defect off
// (FAULTS=none), so the screens behave exactly as the user guide describes. Same as
// `FAULTS=none npm start`, on any platform.
process.env.FAULTS = 'none';
await import('../src/main.js');
