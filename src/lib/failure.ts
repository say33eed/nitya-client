export type FailureKind =
  'error' | 'not-found' | 'unavailable' | 'sign-in' | 'forbidden' | 'blocked' | 'rate-limit';

export function failureKind(status: number): FailureKind {
  if (status === 401) return 'sign-in';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (status === 429) return 'rate-limit';
  if (status === 0 || status >= 500) return 'unavailable';
  return 'error';
}

// Read failures have a stable, safe message even when the API returns HTML.
export const readFailureMessages = {
  'sign-in': 'Please sign in to continue.',
  forbidden: 'You do not have permission to access this resource.',
  'not-found': 'The requested resource is no longer available.',
  'rate-limit': 'Too many requests. Please wait a moment and try again.',
  unavailable: 'Service temporarily unavailable. Please try again.',
  error: 'Unable to load this information. Please try again.',
  blocked: 'Your account is blocked.',
} satisfies Record<FailureKind, string>;

export function messageKind(message: string): FailureKind {
  return (
    (Object.keys(readFailureMessages) as FailureKind[]).find(
      (kind) => readFailureMessages[kind] === message,
    ) ?? 'error'
  );
}
