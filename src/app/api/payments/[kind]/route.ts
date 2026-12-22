import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';
export async function POST(request: NextRequest, context: { params: Promise<{ kind: string }> }) {
  return proxy(request, ['payments', (await context.params).kind]);
}
