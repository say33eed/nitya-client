import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: NextRequest, { params }: Context) {
  return proxy(request, ['manager', 'products', (await params).id]);
}
export async function DELETE(request: NextRequest, { params }: Context) {
  return proxy(request, ['manager', 'products', (await params).id]);
}
