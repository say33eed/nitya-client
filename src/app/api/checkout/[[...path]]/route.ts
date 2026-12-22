import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';
export async function GET(request: NextRequest, context: { params: Promise<{ path?: string[] }> }) {
  return proxy(request, ['checkout', ...((await context.params).path ?? [])]);
}
export function POST(request: NextRequest) {
  return proxy(request, ['checkout']);
}
