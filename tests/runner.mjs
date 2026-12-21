import process from 'node:process';

// Both runners accept named tests with synchronous or asynchronous callbacks.
/** @typedef {() => void | Promise<void>} Callback */
const runner = process.env.VITEST ? await import('vitest') : await import('node:test');

/** @type {(name: string, callback: Callback) => void} */
export const test = runner.test;
