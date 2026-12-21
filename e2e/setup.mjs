import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';

export default async function setup() {
  // Own the Node children directly so Windows teardown needs no shell tree kill.
  const children = [];
  async function stop() {
    await Promise.all(
      children.map(async (child) => {
        if (child.exitCode !== null || child.signalCode) return;
        const exited = once(child, 'exit');
        child.kill();
        const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
        try {
          await exited;
        } finally {
          clearTimeout(timer);
        }
      }),
    );
  }

  async function start(args, url) {
    const ready = async () =>
      fetch(url, { signal: AbortSignal.timeout(1500) })
        .then((response) => response.ok)
        .catch(() => false);
    if (await ready()) throw new Error(`Test address already in use: ${url}`);
    const child = spawn(process.execPath, args, { stdio: 'inherit', windowsHide: true });
    children.push(child);
    await once(child, 'spawn');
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
