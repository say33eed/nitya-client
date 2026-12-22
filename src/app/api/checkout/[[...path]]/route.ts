import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';
export async function GET(request: NextRequest, context: { params: Promise<{ path?: string[] }> }) {
  return proxy(request, ['checkout', ...((await context.params).path ?? [])]);
}
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  return proxy(request, ['checkout', ...((await context.params).path ?? [])]);
}
