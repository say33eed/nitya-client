import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function handler(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxy(request, ['auth', ...path]);
}

export { handler as GET, handler as POST };
