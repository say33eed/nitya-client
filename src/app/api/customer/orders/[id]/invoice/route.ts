import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return proxy(request, ['customer', 'orders', (await context.params).id, 'invoice']);
}
