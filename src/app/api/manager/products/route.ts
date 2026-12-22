import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';
export function GET(request: NextRequest) {
  return proxy(request, ['manager', 'products']);
}
export function POST(request: NextRequest) {
  return proxy(request, ['manager', 'products']);
}
