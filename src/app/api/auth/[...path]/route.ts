import { NextRequest, NextResponse } from 'next/server';
import { proxy } from '@/lib/api-proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function handler(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const response = await proxy(request, ['auth', ...path]);
  if (request.method === 'GET' && path.join('/') === 'callback/google' && response.status >= 400) {
    return NextResponse.redirect(new URL('/login?oauthError=1', request.url), {
      status: 303,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
  return response;
}

export { handler as GET, handler as POST };
