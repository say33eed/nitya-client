import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';
export function POST(request: NextRequest) {
  return proxy(request, ['admin', 'category-images']);
}
