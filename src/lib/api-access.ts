// Server-only: exchange the HttpOnly session for a JWT when its cookie expires.
export async function apiAccess(origin: string, headers: Headers, force = false) {
  const cookie = headers.get('cookie') ?? '';
  if (
    !cookie ||
    (!force && cookie.split(';').some((part) => part.trim().startsWith('nitya_access=')))
  ) {
    return { headers, cookies: [] as string[] };
  }
  const response = await fetch(new URL('/api/access-token', origin), {
    headers,
    cache: 'no-store',
    redirect: 'manual',
  });
  if (response.status === 401) return { headers, cookies: [] as string[] };
  if (!response.ok) throw new Error('Access token exchange failed');
  const { token } = (await response.json()) as { token: string };
  if (typeof token !== 'string' || !token) throw new Error('Invalid access token response');
  headers = new Headers(headers);
  headers.set('authorization', `Bearer ${token}`);
  return { headers, cookies: response.headers.getSetCookie() };
}

// Retry only a rejection emitted by the authorization middleware before route execution.
export async function fetchWithAccess(target: URL, headers: Headers, init: RequestInit = {}) {
  let access = await apiAccess(target.origin, headers);
  const send = () =>
    fetch(target, { ...init, headers: access.headers, cache: 'no-store', redirect: 'manual' });
  let response = await send();
  if (response.status === 401 && response.headers.get('x-nitya-access-renew') === '1') {
    const renewed = await apiAccess(target.origin, headers, true);
    if (renewed.headers.has('authorization')) {
      await response.body?.cancel();
      access = renewed;
      response = await send();
    }
  }
  return { response, cookies: access.cookies };
}
