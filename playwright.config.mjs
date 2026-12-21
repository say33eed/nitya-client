const config = {
  forbidOnly: Boolean(process.env.CI),
  testDir: './e2e',
  globalSetup: './e2e/setup.mjs',
  use: { baseURL: 'http://127.0.0.1:3417' },
};

export default config;
