import { readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';

export default async function setup() {
  const origin = 'http://127.0.0.1:4417';
  const rebuild =
    'Missing or incompatible production build. Set API_ORIGIN=' +
    origin +
    ' and run npm run build before test:e2e.';
  let routes;
  try {
    routes = JSON.parse(await readFile('.next/routes-manifest.json', 'utf8'));
  } catch {
    throw new Error(rebuild);
  }
  const rules = Object.values(routes.rewrites ?? {})
    .flat()
    .filter((rule) => rule?.source === '/api/health');
  if (rules.length !== 1 || rules[0].destination !== origin + '/health') throw new Error(rebuild);

  for (const port of [3417, 4417]) {
    const probe = createServer();
    try {
      probe.listen(port, '127.0.0.1');
      await once(probe, 'listening');
    } catch (cause) {
      throw new Error('Cannot bind test port ' + port + ': ' + cause.code, { cause });
    } finally {
      if (probe.listening) await probe[Symbol.asyncDispose]();
    }
  }

  // Own the Node children directly so Windows teardown needs no shell tree kill.
  const children = [];
  async function stop() {
    const results = await Promise.allSettled(
      children.map(async (child) => {
        if (child.exitCode !== null || child.signalCode) return;
        const exited = once(child, 'exit', { signal: AbortSignal.timeout(8000) });
        child.kill();
        const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
        try {
          await exited;
        } finally {
          clearTimeout(timer);
        }
      }),
    );
    for (const result of results) if (result.status === 'rejected') throw result.reason;
  }

  async function start(args, url) {
    const ready = async () =>
      fetch(url, { signal: AbortSignal.timeout(1500) })
        .then(async (response) => {
          await response.body?.cancel();
          return response.ok;
        })
        .catch(() => false);
    const child = spawn(process.execPath, args, {
      stdio: 'inherit',
      windowsHide: true,
      env: { ...process.env, API_ORIGIN: origin, NODE_ENV: 'production' },
    });
    await once(child, 'spawn');
    children.push(child);
    const deadline = Date.now() + 60000;
    while (Date.now() < deadline && child.exitCode === null && !child.signalCode) {
      if (await ready()) return;
      await delay(200);
    }
    throw new Error(`Failed to start ${url}`);
  }

  try {
    await start(['e2e/health-server.mjs'], 'http://127.0.0.1:4417/health');
    await start(
      ['node_modules/next/dist/bin/next', 'start', '--port', '3417', '--hostname', '127.0.0.1'],
      'http://127.0.0.1:3417',
    );
    return stop;
  } catch (error) {
    await stop();
    throw error;
  }
}
