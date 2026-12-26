import { fetchWithAccess } from './api-access';
import { NextRequest, NextResponse } from 'next/server';
import { apiOrigin } from '@/config/env.mjs';

export async function proxy(request: NextRequest, path: string[]) {
  if (path.some((part) => !part || part === '.' || part === '..' || /[/\\]/.test(part))) {
    return NextResponse.json({ error: { message: 'Route not found.' } }, { status: 404 });
  }
  try {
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
    const privateGroup =
      ['account', 'admin', 'manager', 'customer', 'cart', 'checkout', 'ai'].includes(
        path[0] ?? '',
      ) ||
      (path[0] === 'products' && path.length === 2 && path[1] !== 'categories');
    const init: RequestInit = {
      method: request.method,
      headers,
      body:
        request.method === 'GET' || request.method === 'HEAD'
          ? undefined
          : await request.arrayBuffer(),
      redirect: 'manual',
      cache: 'no-store',
    };
    const { response, cookies } = privateGroup
      ? await fetchWithAccess(target, headers, init)
      : { response: await fetch(target, init), cookies: [] as string[] };
    const outgoing = new Headers();
    for (const [name, value] of response.headers) {
      if (
        ![
          'content-length',
          'content-encoding',
          'transfer-encoding',
          'connection',
          'set-cookie',
          'x-nitya-access-renew',
        ].includes(name.toLowerCase())
      )
        outgoing.set(name, value);
    }
    for (const cookie of response.headers.getSetCookie()) outgoing.append('set-cookie', cookie);
    for (const cookie of cookies) outgoing.append('set-cookie', cookie);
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
