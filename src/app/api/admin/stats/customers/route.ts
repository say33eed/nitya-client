import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';
export const dynamic = 'force-dynamic';
export function GET(request: NextRequest) {
  return proxy(request, ['admin', 'stats', 'customers']);
}
