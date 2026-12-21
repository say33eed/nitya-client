import { apiOrigin } from './src/config/env.mjs';

const api = apiOrigin(process.env.API_ORIGIN);

/** @type {import('next').NextConfig} */
const config = {
  agentRules: false,
  poweredByHeader: false,
  async rewrites() {
    return [{ source: '/api/health', destination: `${api}/health` }];
  },
};

export default config;
