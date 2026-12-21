import { z } from 'zod';

const origin = z.url({ protocol: /^https?$/ }).refine((value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return !url.username && !url.password && value === url.origin;
});

export function apiOrigin(value = 'http://127.0.0.1:4000') {
  const result = origin.safeParse(value);
  if (!result.success) throw new Error('API_ORIGIN must be a bare HTTP(S) origin');
  return result.data;
}
