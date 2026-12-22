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
  try {
    const response = await fetch(target, {
      method: request.method,
      headers,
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
    outgoing.set('cache-control', 'no-store');
    return new NextResponse(response.body, { status: response.status, headers: outgoing });
  } catch {
    return NextResponse.json(
      { error: { message: 'Authentication service unavailable.' } },
      { status: 503 },
    );
  }
}
