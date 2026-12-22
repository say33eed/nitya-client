import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';
export const dynamic = 'force-dynamic';
export function GET(request: NextRequest) {
  return proxy(request, ['admin', 'managers']);
}
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id?: string[] }> },
) {
  const { id } = await params;
  return proxy(request, ['admin', 'managers', ...(id ?? [])]);
}
