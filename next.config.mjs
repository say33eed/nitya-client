import { apiOrigin } from './src/config/env.mjs';

if (process.env.NODE_ENV === 'production' && !process.env.API_ORIGIN) {
  throw new Error('Set API_ORIGIN before building or starting production');
}
const api = apiOrigin(process.env.API_ORIGIN);
if (process.env.VERCEL && !api.startsWith('https://')) {
  throw new Error('API_ORIGIN must use HTTPS on Vercel');
}

/** @type {import('next').NextConfig} */
const config = {
  agentRules: false,
  poweredByHeader: false,
  async rewrites() {
    return [{ source: '/api/health', destination: `${api}/health` }];
  },
};

export default config;
