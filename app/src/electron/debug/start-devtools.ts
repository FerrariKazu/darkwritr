import { initDevtools } from './server.ts';

const port = Number(process.env.DEVTOOLS_PORT ?? 1200);
console.log(`[DEVTOOLS] Booting devtools backend on port ${port} (FORCE_DEVTOOLS=${process.env.FORCE_DEVTOOLS})`);

try {
  initDevtools(port);
} catch (err) {
  console.error('[DEVTOOLS] Failed to start devtools backend:', err);
}