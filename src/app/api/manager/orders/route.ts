import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';
export async function GET(request: NextRequest) {
  return proxy(request, ['manager', 'orders']);
}
