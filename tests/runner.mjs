// Exercise the same assertions with Vitest and the offline Node runner.
const runner = process.env.VITEST ? await import('vitest') : await import('node:test');

export const test = runner.test;
