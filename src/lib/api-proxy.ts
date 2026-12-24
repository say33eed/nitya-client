import { apiAccess } from './api-access';
import { NextRequest, NextResponse } from 'next/server';
import { apiOrigin } from '@/config/env.mjs';

export async function proxy(request: NextRequest, path: string[]) {
  if (path.some((part) => !part || part === '.' || part === '..' || /[/\\]/.test(part))) {
    return NextResponse.json({ error: { message: 'Route not found.' } }, { status: 404 });
  }
  const target = new URL(
    '/api/' + path.map(encodeURIComponent).join('/'),
    apiOrigin(process.env.API_ORIGIN),
  );
  target.search = request.nextUrl.search;
  const headers = new Headers();
  for (const name of ['accept', 'content-type', 'cookie', 'user-agent', 'origin', 'referer']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set('x-forwarded-host', request.nextUrl.host);
  headers.set('x-forwarded-proto', request.nextUrl.protocol.slice(0, -1));
  try {
    const privateGroup = [
      'account',
      'admin',
      'manager',
      'customer',
      'cart',
      'checkout',
      'ai',
    ].includes(path[0] ?? '');
    const access = privateGroup
      ? await apiAccess(target.origin, headers)
      : { headers, cookies: [] as string[] };
    const response = await fetch(target, {
      method: request.method,
      headers: access.headers,
      body:
        request.method === 'GET' || request.method === 'HEAD'
          ? undefined
          : await request.arrayBuffer(),
      redirect: 'manual',
      cache: 'no-store',
    });
    const outgoing = new Headers();
    for (const [name, value] of response.headers) {
      if (
        ![
          'content-length',
          'content-encoding',
          'transfer-encoding',
          'connection',
          'set-cookie',
        ].includes(name.toLowerCase())
      )
        outgoing.set(name, value);
    }
    for (const cookie of response.headers.getSetCookie()) outgoing.append('set-cookie', cookie);
    for (const cookie of access.cookies) outgoing.append('set-cookie', cookie);
    outgoing.set('cache-control', 'no-store');
    return new NextResponse(response.body, { status: response.status, headers: outgoing });
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined;
    const code = cause && typeof cause === 'object' && 'code' in cause ? cause.code : undefined;
    console.error('API upstream connection failed', {
      group: path[0],
      method: request.method,
      code: typeof code === 'string' && /^[A-Z0-9_]+$/.test(code) ? code : 'UNKNOWN',
    });
    return NextResponse.json(
      {
        error: {
          code: 'UPSTREAM_UNAVAILABLE',
          message:
            path[0] === 'cart'
              ? 'Cart service temporarily unavailable. Check your cart before trying again.'
              : 'Service temporarily unavailable. Please try again.',
        },
      },
      { status: 503 },
    );
  }
}
