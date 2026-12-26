import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';

type Context = { params: Promise<{ path?: string[] }> };
async function forward(request: NextRequest, { params }: Context) {
  const { path } = await params;
  return proxy(request, ['manager', 'categories', ...(path ?? [])]);
}
export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
