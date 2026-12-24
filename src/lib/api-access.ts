// Server-only: exchange the HttpOnly session for a JWT when its cookie expires.
export async function apiAccess(origin: string, headers: Headers) {
  const cookie = headers.get('cookie') ?? '';
  if (!cookie || cookie.split(';').some((part) => part.trim().startsWith('nitya_access='))) {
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
  headers.set('authorization', `Bearer ${token}`);
  return { headers, cookies: response.headers.getSetCookie() };
}
