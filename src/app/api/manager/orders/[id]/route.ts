import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return proxy(request, ['manager', 'orders', (await params).id]);
}
