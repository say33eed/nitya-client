export function intendedRoute(next?: string) {
  return next &&
    next.startsWith('/') &&
    !next.startsWith('//') &&
    !next.includes('\\') &&
    !/[\u0000-\u0020]/.test(next)
    ? next
    : '/dashboard';
}

export function authHref(path: string, next?: string | null) {
  return next ? `${path}?next=${encodeURIComponent(intendedRoute(next))}` : path;
}
